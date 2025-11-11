import Customer from '../../models/Customer.js';
import { uploadImage, deleteImage } from '../../config/localStorage.js';
import { buildTenantQuery } from '../../middleware/tenantIsolation.js';
import { v4 as uuidv4 } from 'uuid';

export const getCustomers = async (req, res) => {
  try {
    const { search } = req.query;
    const query = buildTenantQuery(req, {
      ...(search && {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { phone: { $regex: search, $options: 'i' } }
        ]
      })
    });
    const customers = await Customer.find(query).sort('-createdAt');
    res.status(200).json({ success: true, count: customers.length, customers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching customers' });
  }
};

export const getCustomer = async (req, res) => {
  try {
    const customer = await Customer.findOne({
      customer_id: req.params.id,
      owner_id: req.tenantId
    });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.status(200).json({ success: true, customer });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching customer' });
  }
};

export const createCustomer = async (req, res) => {
  try {
    const { name, phone, photo_base64 } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ success: false, message: 'Please provide name and phone' });
    }

    // Check if customer with phone already exists for this tenant
    const existing = await Customer.findOne({ owner_id: req.tenantId, phone });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Customer with this phone already exists' });
    }

  let photoUrl = null;
  let cloudinaryPublicId = null;

    if (photo_base64 || req.file) {
      let imageResult;
      if (req.file) {
        const base64 = req.file.buffer.toString('base64');
        const dataURI = `data:${req.file.mimetype};base64,${base64}`;
        imageResult = await uploadImage(dataURI, 'customers', req.tenantId);
      } else {
        imageResult = await uploadImage(photo_base64, 'customers', req.tenantId);
      }
      photoUrl = imageResult.url;
      cloudinaryPublicId = imageResult.public_id;
    }

    const customer = await Customer.create({
      customer_id: uuidv4(),
      owner_id: req.tenantId,
      name, phone,
      photo_url: photoUrl,
      cloudinary_public_id: cloudinaryPublicId
    });

    res.status(201).json({ success: true, message: 'Customer created successfully', customer });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating customer', error: error.message });
  }
};

export const updateCustomer = async (req, res) => {
  try {
    const { name, phone } = req.body;
    const customer = await Customer.findOne({ customer_id: req.params.id, owner_id: req.tenantId });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    if (name) customer.name = name;
    if (phone) customer.phone = phone;
    await customer.save();

    res.status(200).json({ success: true, message: 'Customer updated successfully', customer });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating customer' });
  }
};

export const deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findOne({ customer_id: req.params.id, owner_id: req.tenantId });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    if (customer.cloudinary_public_id) await deleteImage(customer.cloudinary_public_id);
    await Customer.deleteOne({ customer_id: req.params.id });

    res.status(200).json({ success: true, message: 'Customer deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting customer' });
  }
};

export default {
  getCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer
};
