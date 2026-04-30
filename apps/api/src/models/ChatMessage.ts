import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface ChatMessageAttributes {
  id: number;
  document_id: number;
  user_id: number;
  role: 'user' | 'assistant';
  content: string;
  created_at?: Date;
}

interface ChatMessageCreationAttributes extends Optional<ChatMessageAttributes, 'id' | 'created_at'> {}

class ChatMessage extends Model<ChatMessageAttributes, ChatMessageCreationAttributes> implements ChatMessageAttributes {
  public id!: number;
  public document_id!: number;
  public user_id!: number;
  public role!: 'user' | 'assistant';
  public content!: string;
  public readonly created_at!: Date;
}

ChatMessage.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    document_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'documents', key: 'id' },
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'users', key: 'id' },
    },
    role: {
      type: DataTypes.ENUM('user', 'assistant'),
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT('long'),
      allowNull: false,
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'chat_messages',
    timestamps: false,
    indexes: [{ fields: ['document_id'] }],
  }
);

export default ChatMessage;
