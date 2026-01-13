
export enum UserStatus {
  DEMO = 'DEMO',
  FEEDBACK_REQUIRED = 'FEEDBACK_REQUIRED',
  BLOCKED = 'BLOCKED',
  FULL = 'FULL'
}

export enum MessageRole {
  USER = 'USER',
  ASSISTANT = 'ASSISTANT'
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: Date;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: Date;
  messages?: Message[];
}

export interface UserProfile {
  id: string;
  status: UserStatus;
  demoTurnsLeft: number;
  createdAt: Date;
  messageCount: number;
  conversationCount: number;
}
