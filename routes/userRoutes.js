const router = require('express').Router();

const { registerUser, verifyEmail, loginUser, forgotPassword, resetPassword, resendOtp, changePassword, getUser, updateUser, uploadProfilePicture } = require('../controller/user');
const { registerUserValidation, loginUserValidation, verifyEmailValidation, forgotPasswordValidation, resetPasswordValidation, changePasswordValidation, updateProfileValidation} = require("../validation/userValidation.js");
const { authenticate } = require('../middlewares/authentication.js');

const upload = require('../middlewares/multer.js');

router.post('/register', registerUserValidation, registerUser);
router.post('/verify-email', verifyEmailValidation, verifyEmail);
router.post('/login', loginUserValidation, loginUser);
router.post('/forgot-password', forgotPasswordValidation, forgotPassword)
router.post('/reset-password', resetPasswordValidation, resetPassword)
router.post('/resend-otp', resendOtp)

router.get('/profile', authenticate, getUser);

router.patch('/change-password', changePasswordValidation, changePassword)
router.patch('/profile', authenticate, updateProfileValidation, updateUser);
router.patch('profile-picture', upload.single('profilePicture'), uploadProfilePicture)

module.exports = router    