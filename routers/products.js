const { Category } = require('../models/category');
const {Product} = require('../models/product')
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const multer = require('multer');

const FILE_TYPE_MAP =  {
    'image/png': 'png',
    'image/jpeg': 'jpeg',
    'image/jpg': 'jpg',
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const isValid = FILE_TYPE_MAP[file.mimetype];
        let uploadError = new Error('invalid image type');

        if(isValid) {
            uploadError= null
        }
        cb(uploadError, 'public/uploads') 
    },
    filename: function(req, file, cb) {
        const fileName = file.originalname.split(' ').join('-');
        const extension = FILE_TYPE_MAP[file.mimetype];
        cb(null, `${fileName}-${Date.now()}.${extension}`)
    }
})
const uploadOptions = multer({ storage: storage });

router.get(`/`, async (req,res) => {  
    
    let filter = {};

    if(req.query.categories){
        filter = {category: req.query.categories.split(',')}
    }

    const productList = await Product.find(filter).populate('category');//.select('name image -_id')  
    if(!productList) {
        res.status(500).json({
            success: false
        })
    }
    res.send(productList);
})

router.get(`/:id`, async (req,res) => {
    const product = await Product.findById(req.params.id).populate('category');
    if(!product) {
        res.status(500).json({
            success: false
        })
    }
    res.send(product);
})

router.post(`/`, uploadOptions.single('image') , async (req,res) => {
    const categoryId = req.body.category || req.body.Category; 
    if (!mongoose.isValidObjectId(categoryId)) return res.status(400).send('Invalid Category Id');
    const category = await Category.findById(categoryId);
    if(!category) return res.status(400).send('Invalid Category');

    const file = req.file;
    if (!req.file) {
        return res.status(400).send('No image in the request');
    }
 
    const fileName = req.file.filename; 

    const basePath = `${req.protocol}://${req.get('host')}/public/uploads/`; 
    
    let product = new Product({
        name: req.body.name,
        description: req.body.description,
        richDescription: req.body.richDescription,
        image: `${basePath}${fileName}`, 
        brand: req.body.brand,
        price: req.body.price,
        category: categoryId, 
        countInStock: req.body.countInStock,
        rating: req.body.rating,
        numReviews: req.body.numReviews,
        isFeatured: req.body.isFeatured,
    })
    product = await product.save();

    if(!product)
        return res.status(500).send('The product cannot be created')
    res.send(product)
})

router.put('/:id', uploadOptions.single('image'), async(req, res) => {
    if(!mongoose.isValidObjectId(req.params.id)) {
        res.status(400).send('Invalid Product Id')
    }
    if (!mongoose.isValidObjectId(req.body.category)) return res.status(400).send('Invalid Category Id');
    const category = await Category.findById(req.body.category);
    if(!category) return res.status(400).send('Invalid Category');

    const product = await Product.findById(req.params,id);
    if(!product) {
        return res.status(400).send('Invalid Product!')
    } 

    const file = req.file;
    let imagepath;

    if(file) {
        const fileName = file.filename
        const basePath = `${req.protocol}://${req.get('host')}/public/uploads/`;
        imagepath = `${basePath}${fileName}`;
    } else {
        imagepath = product.image;
    }

    const updatedProduct = await Product.findByIdAndUpdate(
        req.params.id,
        {
            name: req.body.name,
            description: req.body.description,
            richDescription: req.body.richDescription,
            image: imagepath,
            brand: req.body.brand,
            price: req.body.price,
            category: req.body.category,
            countInStock: req.body.countInStock,
            rating: req.body.rating,
            numReviews: req.body.numReviews,
            isFeatured: req.body.isFeatured,
        },
        {new: true}
    )
     if(!updatedProduct)
        return res.status(500).send('the product cannot be updated!')

    res.send(updatedProduct); 
})

router.delete('/:id', async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if(product) {
            return res.status(200).json({
                success: true,
                message: 'the product is deleted!'
            })
        }else {
            return res.status(404).json({
                success: false,
                message:"product not found!"
            })
        }
    } catch(err) {
        return res.status(400).json({
            success: false,
            error: err
        })   
    }
})

router.get(`/get/count`, async (req,res) => {
    try {
        const productCount = await Product.countDocuments();
        if (productCount === undefined) {
            return res.status(500).json({
                success: false
            })
        }
        return res.send({
            productCount: productCount
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            error: err
        })
    }
})

router.get(`/get/featured/:count`, async (req,res) => {
    try {
        const count = req.params.count ? parseInt(req.params.count, 10) : 0;
        let query = Product.find({ isFeatured: true });
        if (count > 0) query = query.limit(count);
        const products = await query;
        if (products === undefined) {
            return res.status(500).json({
                success: false
            })
        }
        return res.send(products);
    } catch (err) {
        return res.status(500).json({
            success: false,
            error: err
        })
    }
})

router.put(
    '/gallery-images/:id', 	
    uploadOptions.array('images', 10), // ✅ Corregido: Usar .array() para múltiples archivos, campo 'images', límite 10
    async (req, res) => {
        // 1. Validar ID del Producto
        if (!mongoose.isValidObjectId(req.params.id)) {
            // ✅ Corregido: Usar return para detener el flujo después de enviar la respuesta de error
            return res.status(400).send('Invalid Product Id'); 
        }

        // 2. Procesar Archivos
        const files = req.files; // req.files contiene el array de archivos
        let imagesPaths = [];
        const basePath = `${req.protocol}://${req.get('host')}/public/uploads/`;

        if (files && files.length > 0) {
            // Iteramos sobre el array de archivos
            files.map(file => { 
                // Usamos la propiedad correcta 'filename'
                imagesPaths.push(`${basePath}${file.filename}`); 
            });
        }
        
        // Si no se suben archivos, imagesPaths es un array vacío y se guardará así, lo cual es aceptable.

        // 3. Actualizar el Producto
        // ⚠️ Asumimos que el campo en tu modelo es 'images' (plural) y acepta un array de strings.
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            {
                images: imagesPaths // ✅ Asignamos el array de URLs
            },
            { new: true } // Devolver el documento actualizado
        );

        if (!product)
            return res.status(500).send('The product cannot be updated!');

        res.send(product); 
    }
);

module.exports = router;