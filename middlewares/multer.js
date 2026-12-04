const multer = require('multer');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, './uploads')
    },
    filename: (req, file, cb)=> {
        const date = Date.now()
        const randNumber = Math.floor(Math.random() * 1E8);
        const ext =  file.originalname.split('.').pop()
        const filename =`IMG_${date}_${randNumber}.${ext}`
        cb(null, filename)
    }
});


const fileFilter = (req, file, cb)=> {
    if (file.mimetype.startsWith('image/')){

    } else {
        cb(new Error('Only Image allowed'))
    }
} ;

const limits = {
    fileSize: 1024 * 1024 * 5
}

const upload = multer({
    storage,
    fileFilter,
    limits
})

module.exports = upload