const userModel = require('../model/user.js');
const bcrypt = require('bcrypt');
const sendEmail = require('../utilis/email.js');
const cloudinary = require('../config/cloudinary.js');
const {sendEmailTemplate}= require('../utilis/emailTemplate.js');
const fs = require('fs');
const otp_generator = require('otp-generator');
const jwt = require('jsonwebtoken')

exports.registerUser = async (req, res)=> {
    try {
        const { fullName, email, password, confirmPassword } = req.body;
         const file = req.file.path;

        const user = await userModel.findOne({ email: email.toLowerCase() });
        if (user) {
            return res.status(400).json({
                message: `User with Email: ${email} already exists`
            })
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                message: "Confirm Password does not match"
            })
        }

        const saltedRounds = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, saltedRounds)

        const otp = otp_generator.generate(6, {lowerCaseAlphabets: false, upperCaseAlphabets: false, specialChars: false });

        const data = {
            fullName,
            email: email.toLowerCase(),
            password: hashedPassword,
            otp,
            profilePicture: {
                imagePath: file,
                imageId: file
            }
        }

        const newUser = await userModel.create(data);

        const emailContent = {
            name: newUser.fullName,
            email: newUser.email,
            subject: "Welcome to THE CURVE AFRICA",
            htmlContent: sendEmailTemplate(newUser.fullName, otp)
        }

        await sendEmail(emailContent)

        res.status(201).json({
            message: "User created successfully",
            data: newUser
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}


exports.loginUser = async (req, res) => {
    try {
        const { email, password }= req.body;
        const user = await userModel.findOne({email: email.toLowerCase() })
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            })
        }


        const isPasswordCorrect = await bcrypt.compare(password, user.password)
        console.log(isPasswordCorrect)
        if (isPasswordCorrect == false) {
            return res.status(400).json({
                message: "Invalid Password"
            })
        }

        if (user.isVerified == false) {
            return res.status(400).json({
                message: 'User not verified, please check your email for the OTP sent to you.'
            })
        }

        const token = await jwt.sign({
            id: user._id,
            fullName: user.fullName,
            email: user.email
        }, process.env.JWT_SECRET, {expiresIn: '5 minutes'})

        res.status(200).json({
            message: "Login successful",
            data: user,
            token
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

exports.verifyEmail = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const user = await userModel.findOne({ email: email.toLowerCase() })
        if (!user) {
            return res.status(400).json({
                message: "User not found "
            })
        }

        user.isVerified = true;
        user.otp = null

        await user.save()

        res.status(200).json({
            message: 'Email verified successfully',
            data: user
        })

    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await userModel.findOne({email: email.toLowerCase() })
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            })
        }

        const otp = otp_generator.generate(6, {lowerCaseAlphabets: false, upperCaseAlphabets: false, specialChars: false });

        const emailContent = {
            subject: 'Password Reset',
            email,
            name: user.fullName,
            htmlContent: sendEmailTemplate(user.fullName, otp)
        }

        user.otp = otp;
        await sendEmail(emailContent)
        await user.save()

        res.status(200).json({
            message: 'Forgot Password is successfully',
            data: user
        })

    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

exports.resetPassword = async (req, res) => {
    try {
        const { email, otp, newPassword, confirmPassword } = req.body;
        const user = await userModel.findOne({ email: email.toLowerCase()});
        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            })
        }

        if (user.otp !== otp) {
            return res.status(401).json({
                message: "Invalid OTP"
            })
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: "Confirm Password does not match"
            })
        }

        const saltedRounds = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, saltedRounds)
        user.password = hashedPassword
        user.otp = null
        await user.save()

        res.status(200).json({
            message: 'Password Reset Successfully'
        })
    } catch (error) {
       res.status(500).json({
        message: error.message
       })
    }
}

exports.resendOtp = async (req, res) => {
    try {
        const {email} = req.body;
        const user = await userModel.findOne({email: email.toLowerCase()})
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            })
        }

        const otp = otp_generator.generate(6, {  lowerCaseAlphabets: false, upperCaseAlphabets: false, specialChars: false });

        const otpExpiresAt = new Date(Date.now() + 2 * 60 * 1000)

        const emailContent = {
            subject: "OTP Resend",
            email,
            name: user.fullName,
            htmlContent: this.resendOtpTemplate(user.fullName, otp, otpExpiresAt.toLocaleString())
        }

        user.otp = otp
        user.otpExpiresAt = otpExpiresAt
        await sendEmail(emailContent)
        await user.save()

        res.status(200).json({
            message: "New OTP sent. please check your inbox"
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

exports.changePassword = async (req, res) => {
    try {
        const { id, email } = req.user;
        const {oldPassword, newPassword, confirmPassword } = req.body;
        const user = await userModel.findById(id)

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: "new and confirm password must match"
            })
        }

        if (!verifyPassword) {
            return res.status(400).json({
                message: "Incorrect old password"
            })
        }

        const saltedRounds = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(newPassword, saltedRounds)

        user.password = hashedPassword
        await user.save()

        res.status(200).json({
            message: "password changed successfully"
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}
exports.getUser = async (req, res) => {
    try {
        const {id} = req.user._id;
        const user = await userModel.findById(id)

        if (!user) {
            return res.status(400).json({
                message: 'User not found'
            })
        }

        res.status(200).json({
            message: 'User retrieved successfully',
            data: user
        })

    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

exports.updateUser = async (req, res) => {
    try {
        const { id } = req.user._id;
        const { fullName, email } = req.body;
        const user = await userModel.findByIdAndUpdate(id, { fullName, email }, { new: true })

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            })
        } 

        const User = {
            fullName,
            email,
            password
        }

        res.status(201).json({
        message: 'User Added Successfully',
        data: User
       })

    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

exports.uploadProfilePicture = async (req, res) => {
    try {
        const { id } = req.user._id;
        const user = await userModel.findById(id);
        if (!user) {
            return res.status(404).json({
                message: 'User not found'
                
            })
        }

        if (req.file) {
            const oldFilePath = user.profilePicture?.url;
            if (oldFilePath) {
                fs.unlinkSync(oldFilePath);
            }
            user.profilePicture = req.file.path;
        }

        if (!req.file) {
            return res.status(400).json({
                message: 'Please select a profile picture'
            })
        }

        const oldPublicId = user.profilePicture?.publicId;

        user.profilePicture = {
            url: uploadedImage.secure_url,
            publicId: uploadedImage.public_id
        };

        await user.save();

        if (oldPublicId) {
            try {
                await cloudinary.uploader.destroy(oldPublicId);
            } catch (Error) {
                console.error('Old image deletion failed:', Error.message);
            }
        }

         return res.status(200).json({
            message: 'Profile picture uploaded successfully',
            profilePicture: user.profilePicture
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}




// const uploadProfilePicture = async (req, res) => {
//     let uploadedImage;

//     try {
//         if (!req.file) {
//             return res.status(400).json({
//                 message: 'Please select a profile picture'
//             });
//         }

//         const user = await userModel.findById(req.user._id);

//         // Upload image to Cloudinary using memory storage
//         uploadedImage = await new Promise((resolve, reject) => {

//             const stream = cloudinary.uploader.upload_stream(
//                 {
//                     folder: 'user_profile_pictures',
//                     resource_type: 'image'
//                 },
//                 (error, result) => {
//                     if (error) {
//                         return reject(error);
//                     }

//                     resolve(result);
//                 }
//             );

//             stream.end(req.file.buffer);
//         });

//         const oldPublicId = user.profilePicture?.publicId;

//         // Save new image details in MongoDB
//         user.profilePicture = {
//             url: uploadedImage.secure_url,
//             publicId: uploadedImage.public_id
//         };

//         await user.save();

//         // Delete previous image after saving the new one
//         if (oldPublicId) {
//             try {
//                 await cloudinary.uploader.destroy(oldPublicId);
//             } catch (deleteError) {
//                 console.error('Old image deletion failed:', deleteError.message);
//             }
//         }

//         return res.status(200).json({
//             message: 'Profile picture uploaded successfully',
//             profilePicture: user.profilePicture
//         });

//     } catch (error) {

//         // If database saving fails, remove the new Cloudinary image
//         if (uploadedImage?.public_id) {
//             await cloudinary.uploader.destroy(uploadedImage.public_id)
//                 .catch((deleteError) => {
//                     console.error('Cloudinary cleanup failed:', deleteError.message);
//                 });
//         }

//         return res.status(500).json({
//             message: 'Profile picture upload failed'
//         });
//     }
// };