import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const adminActionLogSchema = new mongoose.Schema({
  log_id: {
    type: String,
    default: () => uuidv4(),
    unique: true,
    required: true
  },
  admin_user_id: {
    type: String,
    required: true
  },
  target_owner_id: {
    type: String,
    required: true,
    index: true
  },
  action_type: {
    type: String,
    enum: ['Credit Adjustment', 'Account Pause', 'Account Delete', 'Plan Change', 'Bonus Grant', 'Account Reactivate'],
    required: true
  },
  details: {
    type: String,
    required: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true,
  collection: 'admin_action_logs'
});

// Indexes
adminActionLogSchema.index({ admin_user_id: 1, createdAt: -1 });
adminActionLogSchema.index({ target_owner_id: 1, createdAt: -1 });
adminActionLogSchema.index({ action_type: 1 });

const AdminActionLog = mongoose.model('AdminActionLog', adminActionLogSchema);

export default AdminActionLog;
