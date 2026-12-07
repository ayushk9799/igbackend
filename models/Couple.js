import mongoose from 'mongoose';

const currentPhotoSchema = new mongoose.Schema({
    fileKey: { type: String, trim: true },
    imageUrl: { type: String, trim: true },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    mimeType: { type: String, default: 'image/jpeg', trim: true },
    revision: { type: Number, min: 0 },
    updatedAt: { type: Date },
}, { _id: false });

// A Letters city for one partner who hasn't shared a real location yet.
// setBy is that partner, or the other partner who pinned it for them.
const letterPinSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    setBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    source: { type: String, enum: ['pin', 'device'], default: 'pin' },
    updatedAt: { type: Date },
}, { _id: false });

const coupleSchema = new mongoose.Schema({
    // Both partners (sorted by ID for consistent lookups)
    partner1: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    partner2: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    // Connection date when they paired
    connectionDate: {
        type: Date,
        required: true,
        default: Date.now,
    },
    // Date the relationship began, shared by the couple.
    relationshipStartDate: {
        type: Date,
    },
    relationshipStartDatePromptUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    ritualTimezone: {
        type: String,
        default: null,
        trim: true,
    },
    ritualResetHour: {
        type: Number,
        min: 0,
        max: 23,
        default: 5,
    },
    // Ritual date (YYYY-MM-DD) we last sent the "challenge is ready" push for.
    ritualOpenNotifiedDate: {
        type: String,
        default: null,
    },
    // Status of the relationship
    status: {
        type: String,
        enum: ['active', 'unpaired'],
        default: 'active',
    },
    // Date when unpaired (if applicable)
    unpairedDate: {
        type: Date,
    },
    // One shared live canvas for the active couple.
    liveScribble: {
        paths: { type: Array, default: [] },
        canvasWidth: { type: Number, default: 350 },
        canvasHeight: { type: Number, default: 350 },
        updatedByUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        updatedByUserName: { type: String },
        updatedAt: { type: Date },
    },
    // Each partner owns exactly one outgoing photo. Sending again replaces
    // only that partner's slot; this is intentionally not a photo history.
    partner1CurrentPhoto: {
        type: currentPhotoSchema,
        default: undefined,
    },
    partner2CurrentPhoto: {
        type: currentPhotoSchema,
        default: undefined,
    },
    // Fallback cities for Letters. A partner's real shared location always wins.
    letterPins: {
        type: [letterPinSchema],
        default: [],
    },
}, {
    timestamps: true,
});

// Static method to generate a consistent coupleId from two user IDs
coupleSchema.statics.generateCoupleId = function (userId1, userId2) {
    const ids = [userId1.toString(), userId2.toString()].sort();
    return ids.join('_');
};

// Static method to find active couple by either partner
coupleSchema.statics.findByPartner = function (userId) {
    return this.findOne({
        status: 'active',
        $or: [
            { partner1: userId },
            { partner2: userId }
        ]
    });
};

// Static method to find couple by both partners
coupleSchema.statics.findByPartners = function (userId1, userId2) {
    const [p1, p2] = [userId1.toString(), userId2.toString()].sort();
    return this.findOne({
        partner1: p1,
        partner2: p2,
        status: 'active'
    });
};

// Virtual coupleId field
coupleSchema.virtual('coupleId').get(function () {
    return `${this.partner1}_${this.partner2}`;
});

// Ensure JSON includes virtuals
coupleSchema.set('toJSON', { virtuals: true });
coupleSchema.set('toObject', { virtuals: true });

// Index for efficient lookups
coupleSchema.index({ partner1: 1, partner2: 1 }, { unique: true });
coupleSchema.index({ partner1: 1, status: 1 });
coupleSchema.index({ partner2: 1, status: 1 });
coupleSchema.index({ status: 1 });

const Couple = mongoose.model('Couple', coupleSchema);

export default Couple;
