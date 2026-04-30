import User from './User';
import Document from './Document';
import Clause from './Clause';
import ChatMessage from './ChatMessage';
import UserPreference from './UserPreference';
import Comparison from './Comparison';

// Define associations
User.hasMany(Document, { foreignKey: 'user_id', as: 'documents', onDelete: 'CASCADE' });
Document.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasOne(UserPreference, { foreignKey: 'user_id', as: 'preferences', onDelete: 'CASCADE' });
UserPreference.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Comparison, { foreignKey: 'user_id', as: 'comparisons', onDelete: 'CASCADE' });
Comparison.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Comparison.belongsTo(Document, { foreignKey: 'document_a_id', as: 'documentA' });
Comparison.belongsTo(Document, { foreignKey: 'document_b_id', as: 'documentB' });

Document.hasMany(Clause, { foreignKey: 'document_id', as: 'clauses', onDelete: 'CASCADE' });
Clause.belongsTo(Document, { foreignKey: 'document_id', as: 'document' });

Document.hasMany(ChatMessage, { foreignKey: 'document_id', as: 'chatMessages', onDelete: 'CASCADE' });
ChatMessage.belongsTo(Document, { foreignKey: 'document_id', as: 'document' });

User.hasMany(ChatMessage, { foreignKey: 'user_id', as: 'chatMessages' });
ChatMessage.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

export { User, Document, Clause, ChatMessage, UserPreference, Comparison };
