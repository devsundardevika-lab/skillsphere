import { Server as SocketIOServer } from "socket.io";
import { Server as HTTPServer } from "http";
import { Message } from "./database";

interface ConnectedUser {
  socketId: string;
  userId: string;
  name: string;
  role: "student" | "mentor";
  room: string;
}

export function setupSocketIO(httpServer: HTTPServer) {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  // Track active online users
  const activeUsers = new Map<string, ConnectedUser>();

  io.on("connection", (socket) => {
    console.log(`Socket client connected: ${socket.id}`);

    // User registers online status & joins a specific classroom room
    socket.on("user:join", async (data: { userId: string; name: string; role: "student" | "mentor"; room: string }) => {
      const { userId, name, role, room } = data;
      const targetRoom = room || "general";

      // Leave old rooms
      const previousSession = activeUsers.get(socket.id);
      if (previousSession && previousSession.room !== targetRoom) {
        socket.leave(previousSession.room);
      }

      // Join new target room
      socket.join(targetRoom);

      // Record profile
      activeUsers.set(socket.id, {
        socketId: socket.id,
        userId,
        name,
        role,
        room: targetRoom,
      });

      console.log(`${name} (${role}) joined room: ${targetRoom}`);

      // Sync active presence list in this room
      broadcastPresenceInRoom(io, targetRoom, activeUsers);

      // Instantly load historic messages for this room
      try {
        const messagesHistory = await Message.find({ room: targetRoom });
        // Retrieve and sort by time, limit to last 50
        const sortedHistory = messagesHistory
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
          .slice(-50);
        socket.emit("chat:history", sortedHistory);
      } catch (err) {
        console.error("Error loading chat history:", err);
      }

      // Send join announcement notification
      socket.to(targetRoom).emit("notification:new", {
        id: `notif-${Date.now()}`,
        type: "presence",
        title: "Peer Joined Room",
        message: `${name} is now online in this course chat.`,
        createdAt: new Date().toISOString()
      });
    });

    // Handle sending a new message
    socket.on("chat:send", async (data: { text: string }) => {
      const activeUser = activeUsers.get(socket.id);
      if (!activeUser) return;

      const { text } = data;
      if (!text || text.trim() === "") return;

      try {
        // Create permanent message record
        const newMessage = await Message.create({
          room: activeUser.room,
          senderId: activeUser.userId,
          senderName: activeUser.name,
          senderRole: activeUser.role,
          text: text.trim(),
          createdAt: new Date().toISOString(),
        });

        // Broadcast to everyone in this room (including sender)
        io.to(activeUser.room).emit("chat:message", newMessage);
      } catch (err) {
        console.error("Error processing sent message:", err);
      }
    });

    // Handle typing status broadcast in active course group workspace channels
    socket.on("chat:typing", (data: { isTyping: boolean }) => {
      const activeUser = activeUsers.get(socket.id);
      if (!activeUser) return;

      socket.to(activeUser.room).emit("chat:typing", {
        userId: activeUser.userId,
        name: activeUser.name,
        isTyping: data.isTyping,
      });
    });

    // Handle deleting a message
    socket.on("chat:delete", async (data: { messageId: string }) => {
      const activeUser = activeUsers.get(socket.id);
      if (!activeUser) return;

      const { messageId } = data;
      if (!messageId) return;

      try {
        const msg = await Message.findById(messageId);
        if (!msg) return;

        // Verify sender authorization or allow deletion: only the message owner or a mentor can delete
        const canDelete = msg.senderId === activeUser.userId || activeUser.role === "mentor";
        if (!canDelete) {
          console.warn(`Unauthorized message deletion attempt of ${messageId} by: ${activeUser.name}`);
          return;
        }

        // Delete from local JSON state file database
        await Message.findByIdAndDelete(messageId);

        // Broadcast deletion event instantly to other clients
        io.to(activeUser.room).emit("chat:deleted", { messageId });
      } catch (err) {
        console.error("Error deleting message:", err);
      }
    });

    // Handle mentor broadcasting course announcements
    socket.on("mentor:announce", (data: { title: string; message: string; courseId: string }) => {
      const { title, message, courseId } = data;
      if (!courseId) return;

      // Broadcast notification event to this course room or general audience
      socket.to(courseId).emit("notification:new", {
        id: `notif-${Date.now()}`,
        type: "announcement",
        title: title || "New Mentor Announcement",
        message: message,
        createdAt: new Date().toISOString()
      });
    });

    // Disconnection
    socket.on("disconnect", () => {
      const departingUser = activeUsers.get(socket.id);
      if (departingUser) {
        console.log(`Socket client disconnected: ${departingUser.name}`);
        const room = departingUser.room;
        activeUsers.delete(socket.id);

        // Update peers remaining in course room
        broadcastPresenceInRoom(io, room, activeUsers);
      }
    });
  });

  return io;
}

function broadcastPresenceInRoom(io: SocketIOServer, room: string, activeUsers: Map<string, ConnectedUser>) {
  const usersInRoom = Array.from(activeUsers.values())
    .filter((u) => u.room === room)
    .map((u) => ({
      userId: u.userId,
      name: u.name,
      role: u.role,
    }));

  // Unique list of users in this specific room
  const uniqueUsers = Array.from(new Map(usersInRoom.map((user) => [user.userId, user])).values());

  io.to(room).emit("presence:update", uniqueUsers);
}
