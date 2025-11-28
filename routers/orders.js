const {Order} = require('../models/order')
const express = require('express');
const { OrderItem } = require('../models/order-item');
const router = express.Router();

router.get(`/`, async (req,res) => {
    const orderList = await Order.find().populate('user', 'name').sort({ 'dateOrdered': -1});

    if(!orderList) {
        res.status(500).json({
            succes: false
        })
    }

    res.send(orderList);
})

router.get(`/:id`, async (req,res) => {
    const order = await Order.findById(req.params.id)
    .populate('user', 'name')
    .populate({ path: 'orderItems', populate:{ path: 'product', populate: 'category'}});

    if(!order) {
        res.status(500).json({
            succes: false
        })
    }

    res.send(order);
})

router.post('/', async (req, res) => {
    const orderItemsIds = Promise.all(req.body.orderItems.map(async orderItem => {
        let  newOrderItem = OrderItem({
            quantity: orderItem.quantity,
            product: orderItem.product
        })

        newOrderItem = await newOrderItem.save();

        return newOrderItem._id;
    }));
    const orderItemsIdsResolved = await orderItemsIds;

    const individualTotals = await Promise.all(orderItemsIdsResolved.map(async (orderItemId) => {
        const orderItem = await OrderItem.findById(orderItemId).populate('product', 'price');
        if (!orderItem || !orderItem.product || orderItem.product.price === undefined) {
             throw new Error('Product price not found for OrderItem ID: ' + orderItemId);
        }
        const subtotal = orderItem.product.price * orderItem.quantity;
        return subtotal;
    }));

    const totalOrderPrice = individualTotals.reduce((accumulator, currentValue) => accumulator + currentValue, 0);
    console.log(totalOrderPrice)
    let order = new Order({
        orderItems: orderItemsIdsResolved,
        shippingAddress: req.body.shippingAddress,
        shippingAddress2: req.body.shippingAddress2,
        city: req.body.city,
        zip: req.body.zip,
        country: req.body.country,
        phone: req.body.phone,
        status: req.body.status,
        totalPrice: totalOrderPrice,
        user: req.body.user,
    })
    order = await order.save();

    if(!order)
        return res.status(404).send('the order cannot be created!')

    res.send(order);
})

router.put('/:id', async(req, res) => {
    const order = await Order.findByIdAndUpdate(
        req.params.id,
        {
            status: req.body.status
        },
        {new: true}
    )
     if(!order)
        return res.status(404).send('the order cannot be created!')

    res.send(order);
})

router.delete('/:id', async (req, res) => {
    try {
        const orderToDelete = await Order.findById(req.params.id);
        if(!orderToDelete) {
            return res.status(404).json({
                succes: false,
                message: "order not found!"
            });
        }
        await OrderItem.deleteMany({ _id: { $in: orderToDelete.orderItems } });

        const deletedOrder = await Order.findByIdAndDelete(req.params.id);
        if(deletedOrder) {
            return res.status(200).json({
                succes: true,
                message: 'the order and its items are deleted!'
            })
        }
    } catch(err) {
        return res.status(500).json({ 
            succes: false,
            error: err.message
        })   
    }
})

router.get('/get/totalsales', async (req, res) => {
    const totalSales =  await Order.aggregate([
        { $group: { _id: null, totalSales: { $sum: '$totalPrice'}}}
    ])

    if(!totalSales) {
        return res.status(400).send('The order sales cannot be genereted')
    }

    res.send({totalSales: totalSales.pop().totalSales})
})

router.get(`/get/count`, async (req,res) => {
    try {
        const orderCount = await Order.countDocuments();
        if (orderCount === undefined) {
            return res.status(500).json({
                success: false
            })
        }
        return res.send({
            orderCount: orderCount
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            error: err
        })
    }
})

router.get(`/get/userorders/:userid`, async (req,res) => {
    const userOrderList = await Order.find({ user: req.params.userid}).populate({ 
        path: 'orderItems', 
        populate:{ 
            path: 'product', 
            populate: 'category'
        }}).sort({ 'dateOrdered': -1});

    if(!userOrderList) {
        res.status(500).json({
            succes: false
        })
    }

    res.send(userOrderList);
})

module.exports = router;