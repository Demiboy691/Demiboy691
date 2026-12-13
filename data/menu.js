const FREE_DELIVERY_THRESHOLD = 35;
const DELIVERY_FEE = 3.5;

const SIZE_EXTRAS = {
  Regular: 0,
  Large: 4
};

const ADDON_PRICES = {
  'Fried Plantain': 3.0,
  'Extra Protein': 4.5,
  'Chilled Zobo': 3.5
};

const ALLOWED_SPICE = new Set(['Mild', 'Medium', 'Extra Hot']);
const ALLOWED_TIP_RATES = new Set([0, 0.1, 0.15, 0.2]);

const PROMO_CODES = {
  WELCOME10: { type: 'percent', value: 0.1, label: '10% off (WELCOME10)' },
  FREEDEL: { type: 'free-delivery', value: 0, label: 'Free delivery (FREEDEL)' }
};

const MENU_ITEMS = [
  { id: 'nigerian-jollof', name: 'Nigerian Jollof Rice', category: 'Nigerian', price: 14.99, image: 'https://www.etsu.edu/international/pictures/christmas/nigeria_jollof_rice-quote-social.jpg', badge: 'Nigerian classic', description: 'Smoky tomato-and-pepper party rice served with sweet fried plantain.', time: '20-25 min', prepMinutes: 22, spiceLabel: 'Medium heat', tags: ['spicy', 'signature'] },
  { id: 'beef-suya', name: 'Beef Suya', category: 'Nigerian', price: 15.99, image: 'https://cheflolaskitchen.com/wp-content/uploads/2023/05/nigerian-suya-27.jpg', badge: 'Open flame', description: 'Char-grilled beef skewers dusted in toasted peanut yaji spice with red onions.', time: '15-20 min', prepMinutes: 17, spiceLabel: 'Bold spice', tags: ['spicy', 'signature'] },
  { id: 'egusi-pounded-yam', name: 'Egusi & Pounded Yam', category: 'Nigerian', price: 17.99, image: 'https://img-global.cpcdn.com/recipes/049779667d1d3d73/680x781cq80/egusi-soup-recipe-main-photo.jpg', badge: 'House soup', description: 'Slow-simmered melon-seed soup with bitterleaf and greens, paired with pounded yam.', time: '20-25 min', prepMinutes: 24, spiceLabel: 'Mild heat', tags: ['signature'] },
  { id: 'ofada-ayamase', name: 'Ofada Rice & Ayamase', category: 'Nigerian', price: 15.99, image: 'https://humblesagefood.com/wp-content/uploads/Ofada-and-Ayamase-sauce.jpg', badge: 'Southwest favorite', description: 'Earthy local rice with bleached palm oil green pepper and locust bean stew.', time: '20-25 min', prepMinutes: 23, spiceLabel: 'Hot', tags: ['spicy', 'signature'] },
  { id: 'pepper-chicken', name: 'Pepper Chicken Plate', category: 'Mains', price: 16.99, image: 'https://images.unsplash.com/photo-1676471984382-a6dd86b507e9?auto=format&fit=crop&w=900&q=85', badge: 'House grill', description: 'Glazed pepper chicken over steamed rice with blistered bell peppers.', time: '15-20 min', prepMinutes: 18, spiceLabel: 'Medium heat', tags: ['spicy', 'signature'] },
  { id: 'catfish-pepper-soup', name: 'Catfish Pepper Soup', category: 'Nigerian', price: 18.99, image: 'https://img-global.cpcdn.com/recipes/374652ce8b7c1a13/680x781cq80/catfish-pepper-soup-recipe-main-photo.jpg', badge: 'Aromatic broth', description: 'Light, warming broth simmered with fresh catfish, uziza, and calabash nutmeg.', time: '20-25 min', prepMinutes: 22, spiceLabel: 'Hot', tags: ['spicy'] },
  { id: 'afang-fufu', name: 'Afang Soup & Fufu', category: 'Nigerian', price: 17.99, image: 'https://bestnigerianfoodinkigali.com/cdn/shop/products/Afangsoup_1024x.jpg?v=1628784514', badge: 'South-South', description: 'Rich leafy afang and waterleaf soup served with smooth, warm fufu.', time: '20-25 min', prepMinutes: 24, spiceLabel: 'Mild heat', tags: [] },
  { id: 'banga-soup', name: 'Banga Soup & Starch', category: 'Nigerian', price: 16.99, image: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85', badge: 'Delta classic', description: 'Fragrant palm-fruit soup scented with banga spice and served with soft starch.', time: '20-25 min', prepMinutes: 23, spiceLabel: 'Mild heat', tags: [] },
  { id: 'tuwo-kuka', name: 'Tuwo Shinkafa & Miyan Kuka', category: 'Nigerian', price: 16.99, image: 'https://img-global.cpcdn.com/recipes/049779667d1d3d73/680x781cq80/egusi-soup-recipe-main-photo.jpg', badge: 'Northern staple', description: 'Soft mashed rice swallow served with savory baobab-leaf soup.', time: '20-25 min', prepMinutes: 22, spiceLabel: 'Mild heat', tags: [] },
  { id: 'yam-porridge', name: 'Yam Porridge (Asaro)', category: 'Nigerian', price: 13.99, image: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85', badge: 'Comfort bowl', description: 'Tender yam simmered in a rich tomato, tatashe, and palm-oil sauce.', time: '20-25 min', prepMinutes: 20, spiceLabel: 'Mild heat', tags: ['veg'] },
  { id: 'beef-skillet', name: 'Beef & Veg Skillet', category: 'Mains', price: 18.99, image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=85', badge: 'Charred & hearty', description: 'Seared beef strips with roasted peppers, caramelized onions, and house spice.', time: '18-22 min', prepMinutes: 19, spiceLabel: 'Medium heat', tags: ['spicy'] },
  { id: 'plantain-bowl', name: 'Sweet Plantain Bowl', category: 'Bowls', price: 14.50, image: 'https://images.unsplash.com/photo-1649255653482-98835d2a5f42?auto=format&fit=crop&w=900&q=85', badge: 'Kitchen bowl', description: 'Caramelized plantain, stewed honey beans, greens, and herb dressing.', time: '12-18 min', prepMinutes: 14, spiceLabel: 'Mild heat', tags: ['quick', 'veg'] },
  { id: 'garden-bowl', name: 'Garden Glow Bowl', category: 'Bowls', price: 12.50, image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=85', badge: 'Market greens', description: 'Crisp greens, roasted seasonal vegetables, ancient grains, and lemon vinaigrette.', time: '10-15 min', prepMinutes: 12, spiceLabel: 'No heat', tags: ['quick', 'veg'] },
  { id: 'moi-moi', name: 'Moi Moi', category: 'Nigerian', price: 7.50, image: 'https://static.wixstatic.com/media/8c17b5_69c352a7f26e458c96229e661ae7bfbc~mv2.jpg', badge: 'Steamed side', description: 'Silky steamed black-eyed pea pudding seasoned with peppers and onions.', time: '10-15 min', prepMinutes: 12, spiceLabel: 'Mild heat', tags: ['quick', 'veg'] },
  { id: 'kilishi', name: 'Kilishi', category: 'Nigerian', price: 7.50, image: 'https://cdn.shopify.com/s/files/1/0807/4903/5848/files/Spicy_Kilishi_Beef_Jerky_African_Style.jpg?v=1738278591', badge: 'Northern snack', description: 'Paper-thin spiced beef jerky coated in roasted groundnut and chili paste.', time: '5-8 min', prepMinutes: 6, spiceLabel: 'Bold spice', tags: ['spicy', 'quick'] },
  { id: 'market-salad', name: 'Market Fresh Salad', category: 'Sides', price: 8.99, image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=85', badge: 'Crisp side', description: 'Cucumber, ripe avocado, heirloom tomato, and fresh parsley vinaigrette.', time: '8-10 min', prepMinutes: 9, spiceLabel: 'No heat', tags: ['quick', 'veg'] },
  { id: 'crispy-plantain', name: 'Crispy Plantain (Dodo)', category: 'Sides', price: 5.50, image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=85', badge: 'Golden side', description: 'Ripe sweet plantain slices fried golden with caramelized edges.', time: '8-10 min', prepMinutes: 8, spiceLabel: 'No heat', tags: ['quick', 'veg'] },
  { id: 'puff-puff', name: 'Puff Puff', category: 'Nigerian', price: 6.50, image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=85', badge: 'Warm pastry', description: 'Light, pillowy fried dough bites dusted with a hint of nutmeg.', time: '8-10 min', prepMinutes: 9, spiceLabel: 'Sweet', tags: ['quick', 'veg'] }
];

module.exports = {
  FREE_DELIVERY_THRESHOLD,
  DELIVERY_FEE,
  SIZE_EXTRAS,
  ADDON_PRICES,
  ALLOWED_SPICE,
  ALLOWED_TIP_RATES,
  PROMO_CODES,
  MENU_ITEMS
};
