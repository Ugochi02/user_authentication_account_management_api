const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true
    }, 
    email: {
        type: String,
        required: true,
        unique: true
    }, 
    password: {
        type: String,
        required: true
    },
    profilePicture: {
        imagePath: { type: String },
        imageId: { type: String }
    },
    isVerified: {
        type: Boolean,
        default: false,
        required: true
    },
    otp: {
        type: String
    },
    otpExpiresAt: {
        type: Date
    }
}, {
    timestamps: true
});

const userModel = mongoose.model('Users', userSchema);

module.exports = userModel;