import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Product from '../models/Product.js';
import Fabric from '../models/Fabric.js';
import Style from '../models/Style.js';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

// Sample image URLs (you can replace these with actual image URLs or paths)
const PLACEHOLDER_IMAGES = {
  // Products
  navyBlueSuit: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800',
  charcoalGraySuit: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800',
  blackTuxedo: 'https://images.unsplash.com/photo-1594938390675-4543832ebf78?w=800',
  lightGraySuit: 'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?w=800',

  // Fabrics
  cottonBlue: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800',
  woolGray: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800',
  linenBeige: 'https://images.unsplash.com/photo-1595341595638-a3f857f65ec1?w=800',
  silkBlack: 'https://images.unsplash.com/photo-1558769132-cb1aea9c763f?w=800',

  // Styles
  classicFit: 'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=800',
  slimFit: 'https://images.unsplash.com/photo-1598808503491-9e5b12ad7f70?w=800',
  modernFit: 'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?w=800',
  tailoredFit: 'https://images.unsplash.com/photo-1594938390675-4543832ebf78?w=800',
};

// Default Products Data
const defaultProducts = [
  {
    name: 'Navy Blue Classic Suit',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.navyBlueSuit,
    thumbnail_url: PLACEHOLDER_IMAGES.navyBlueSuit,
    medium_url: PLACEHOLDER_IMAGES.navyBlueSuit,
    description: 'Classic navy blue suit perfect for business meetings',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Charcoal Gray Business Suit',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.charcoalGraySuit,
    thumbnail_url: PLACEHOLDER_IMAGES.charcoalGraySuit,
    medium_url: PLACEHOLDER_IMAGES.charcoalGraySuit,
    description: 'Professional charcoal gray suit for corporate events',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Black Formal Tuxedo',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.blackTuxedo,
    thumbnail_url: PLACEHOLDER_IMAGES.blackTuxedo,
    medium_url: PLACEHOLDER_IMAGES.blackTuxedo,
    description: 'Elegant black tuxedo for special occasions',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Light Gray Summer Suit',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.lightGraySuit,
    thumbnail_url: PLACEHOLDER_IMAGES.lightGraySuit,
    medium_url: PLACEHOLDER_IMAGES.lightGraySuit,
    description: 'Lightweight gray suit ideal for summer events',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Classic Navy Blazer',
    category: 'Blazers',
    image_url: PLACEHOLDER_IMAGES.navyBlueSuit,
    thumbnail_url: PLACEHOLDER_IMAGES.navyBlueSuit,
    medium_url: PLACEHOLDER_IMAGES.navyBlueSuit,
    description: 'Versatile navy blazer for smart casual occasions',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Designer Kurta Set',
    category: 'Kurtas',
    image_url: PLACEHOLDER_IMAGES.lightGraySuit,
    thumbnail_url: PLACEHOLDER_IMAGES.lightGraySuit,
    medium_url: PLACEHOLDER_IMAGES.lightGraySuit,
    description: 'Traditional kurta with modern styling',
    is_admin_default: true,
    owner_id: null,
  },
];

// Default Fabrics Data
const defaultFabrics = [
  {
    name: 'Premium Cotton Blue',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.cottonBlue,
    thumbnail_url: PLACEHOLDER_IMAGES.cottonBlue,
    medium_url: PLACEHOLDER_IMAGES.cottonBlue,
    description: 'High-quality cotton fabric in royal blue',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Merino Wool Gray',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.woolGray,
    thumbnail_url: PLACEHOLDER_IMAGES.woolGray,
    medium_url: PLACEHOLDER_IMAGES.woolGray,
    description: 'Luxurious merino wool in charcoal gray',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Italian Linen Beige',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.linenBeige,
    thumbnail_url: PLACEHOLDER_IMAGES.linenBeige,
    medium_url: PLACEHOLDER_IMAGES.linenBeige,
    description: 'Breathable Italian linen in beige',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Silk Blend Black',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.silkBlack,
    thumbnail_url: PLACEHOLDER_IMAGES.silkBlack,
    medium_url: PLACEHOLDER_IMAGES.silkBlack,
    description: 'Elegant silk blend fabric in deep black',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Cotton Twill Navy',
    category: 'Blazers',
    image_url: PLACEHOLDER_IMAGES.cottonBlue,
    thumbnail_url: PLACEHOLDER_IMAGES.cottonBlue,
    medium_url: PLACEHOLDER_IMAGES.cottonBlue,
    description: 'Durable cotton twill in navy blue',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Silk Cotton Blend',
    category: 'Kurtas',
    image_url: PLACEHOLDER_IMAGES.linenBeige,
    thumbnail_url: PLACEHOLDER_IMAGES.linenBeige,
    medium_url: PLACEHOLDER_IMAGES.linenBeige,
    description: 'Comfortable silk-cotton blend for kurtas',
    is_admin_default: true,
    owner_id: null,
  },
];

// Default Styles Data
const defaultStyles = [
  {
    name: 'Classic Two-Piece',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.classicFit,
    thumbnail_url: PLACEHOLDER_IMAGES.classicFit,
    medium_url: PLACEHOLDER_IMAGES.classicFit,
    description: 'Timeless two-piece suit with notch lapel',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Modern Slim Fit',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.slimFit,
    thumbnail_url: PLACEHOLDER_IMAGES.slimFit,
    medium_url: PLACEHOLDER_IMAGES.slimFit,
    description: 'Contemporary slim fit with narrow lapels',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Three-Piece Ensemble',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.modernFit,
    thumbnail_url: PLACEHOLDER_IMAGES.modernFit,
    medium_url: PLACEHOLDER_IMAGES.modernFit,
    description: 'Complete three-piece suit with vest',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Double-Breasted Style',
    category: 'Suits',
    image_url: PLACEHOLDER_IMAGES.tailoredFit,
    thumbnail_url: PLACEHOLDER_IMAGES.tailoredFit,
    medium_url: PLACEHOLDER_IMAGES.tailoredFit,
    description: 'Bold double-breasted suit jacket',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Single Button Blazer',
    category: 'Blazers',
    image_url: PLACEHOLDER_IMAGES.modernFit,
    thumbnail_url: PLACEHOLDER_IMAGES.modernFit,
    medium_url: PLACEHOLDER_IMAGES.modernFit,
    description: 'Minimalist single button blazer design',
    is_admin_default: true,
    owner_id: null,
  },
  {
    name: 'Traditional Straight Cut',
    category: 'Kurtas',
    image_url: PLACEHOLDER_IMAGES.classicFit,
    thumbnail_url: PLACEHOLDER_IMAGES.classicFit,
    medium_url: PLACEHOLDER_IMAGES.classicFit,
    description: 'Classic straight cut kurta style',
    is_admin_default: true,
    owner_id: null,
  },
];

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// Seed function
const seedData = async () => {
  try {
    console.log('\n🌱 Starting seed process...\n');

    // Connect to database
    await connectDB();

    // Clear existing admin defaults (optional)
    const clearExisting = process.argv.includes('--clear');
    if (clearExisting) {
      console.log('🗑️  Clearing existing admin defaults...');
      await Product.deleteMany({ is_admin_default: true });
      await Fabric.deleteMany({ is_admin_default: true });
      await Style.deleteMany({ is_admin_default: true });
      console.log('✅ Existing defaults cleared\n');
    }

    // Seed Products
    console.log('📦 Seeding Products...');
    const productCount = await Product.countDocuments({ is_admin_default: true });
    if (productCount === 0) {
      await Product.insertMany(defaultProducts);
      console.log(`✅ ${defaultProducts.length} products seeded`);
    } else {
      console.log(`⚠️  ${productCount} products already exist, skipping...`);
    }

    // Seed Fabrics
    console.log('\n🧵 Seeding Fabrics...');
    const fabricCount = await Fabric.countDocuments({ is_admin_default: true });
    if (fabricCount === 0) {
      await Fabric.insertMany(defaultFabrics);
      console.log(`✅ ${defaultFabrics.length} fabrics seeded`);
    } else {
      console.log(`⚠️  ${fabricCount} fabrics already exist, skipping...`);
    }

    // Seed Styles
    console.log('\n🎨 Seeding Styles...');
    const styleCount = await Style.countDocuments({ is_admin_default: true });
    if (styleCount === 0) {
      await Style.insertMany(defaultStyles);
      console.log(`✅ ${defaultStyles.length} styles seeded`);
    } else {
      console.log(`⚠️  ${styleCount} styles already exist, skipping...`);
    }

    console.log('\n🎉 Seed process completed successfully!\n');
    console.log('Summary:');
    console.log(`  Products: ${await Product.countDocuments({ is_admin_default: true })}`);
    console.log(`  Fabrics: ${await Fabric.countDocuments({ is_admin_default: true })}`);
    console.log(`  Styles: ${await Style.countDocuments({ is_admin_default: true })}`);
    console.log('');

  } catch (error) {
    console.error('\n❌ Seed error:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('👋 Database connection closed');
  }
};

// Run seed
seedData();
