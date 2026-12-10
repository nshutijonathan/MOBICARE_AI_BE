import { Types } from 'mongoose';
import {
  AIConversationModel,
  AIMessageModel,
  IAIConversation,
  IAIMessage,
  INavigatorContext,
} from '../models';

export const aiConversationRepo = {
  async createConversation(data: Partial<IAIConversation>): Promise<IAIConversation> {
    return AIConversationModel.create(data);
  },

  async findConversationById(id: string | Types.ObjectId): Promise<IAIConversation | null> {
    return AIConversationModel.findById(id);
  },

  async listConversationsByUser(userId: string | Types.ObjectId, limit = 20) {
    return AIConversationModel.find({ userId }).sort({ updatedAt: -1 }).limit(limit);
  },

  async updateContext(
    conversationId: string | Types.ObjectId,
    context: INavigatorContext,
    title?: string
  ): Promise<IAIConversation | null> {
    const update: Record<string, unknown> = { conversationContext: context };
    if (title) update.title = title;
    return AIConversationModel.findByIdAndUpdate(
      conversationId,
      { $set: update },
      { new: true }
    );
  },

  async addMessage(data: Partial<IAIMessage>): Promise<IAIMessage> {
    return AIMessageModel.create(data);
  },

  async getMessages(conversationId: string | Types.ObjectId, limit = 50): Promise<IAIMessage[]> {
    return AIMessageModel.find({ conversationId }).sort({ createdAt: 1 }).limit(limit);
  },

  async deleteConversationsForUser(userId: string | Types.ObjectId): Promise<void> {
    const convs = await AIConversationModel.find({ userId }).select('_id');
    const ids = convs.map((c) => c._id);
    if (ids.length > 0) {
      await AIMessageModel.deleteMany({ conversationId: { $in: ids } });
      await AIConversationModel.deleteMany({ _id: { $in: ids } });
    }
  },
};
