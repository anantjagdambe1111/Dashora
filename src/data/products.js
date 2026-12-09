export const categories = [
  { name: 'Fruits', icon: '🍊', image: 'photo-1610832958506-aa56368176cf' },
  { name: 'Vegetables', icon: '🥑', image: 'photo-1540420773420-3366772f4999' },
  { name: 'Dairy & Eggs', icon: '🥛', image: 'photo-1550583724-b2692b85b150' },
  { name: 'Snacks', icon: '🍿', image: 'photo-1566478989037-eec170784d0b' },
  { name: 'Beverages', icon: '🥤', image: 'photo-1544145945-f90425340c7e' },
  { name: 'Bakery', icon: '🍞', image: 'photo-1509440159596-0249088772ff' },
  { name: 'Personal Care', icon: '🧴', image: 'photo-1608248543803-ba4f8c70ae0b' },
  { name: 'Household Essentials', icon: '🧻', image: 'photo-1583947215259-38e31be8751f' },
];

const image = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&q=80`;

export const products = [
  { id: 'bananas', name: 'Fresh Bananas', detail: '6 pcs · Naturally sweet', category: 'Fruits', price: 42, originalPrice: 55, image: image('photo-1571771894821-ce9b6c11b08e'), emoji: '🍌', tag: 'Bestseller' },
  { id: 'apples', name: 'Royal Gala Apples', detail: '4 pcs · Crisp & juicy', category: 'Fruits', price: 129, originalPrice: 160, image: image('photo-1560806887-1e4cd0b6cbd6'), emoji: '🍎', tag: '20% off' },
  { id: 'oranges', name: 'Nagpur Oranges', detail: '4 pcs · Sweet & tangy', category: 'Fruits', price: 79, image: image('photo-1547514701-42782101795e'), emoji: '🍊' },
  { id: 'avocado', name: 'Creamy Avocado', detail: '1 pc · Ready to eat', category: 'Fruits', price: 89, image: image('photo-1523049673857-eb18f1d7b578'), emoji: '🥑' },
  { id: 'tomatoes', name: 'Farm Fresh Tomatoes', detail: '500 g · Locally grown', category: 'Vegetables', price: 32, originalPrice: 40, image: image('photo-1546094096-0df4bcaaa337'), emoji: '🍅' },
  { id: 'potatoes', name: 'Everyday Potatoes', detail: '1 kg · Fresh harvest', category: 'Vegetables', price: 36, image: image('photo-1518977676601-b53f82aba655'), emoji: '🥔' },
  { id: 'onions', name: 'Red Onions', detail: '1 kg · Kitchen essential', category: 'Vegetables', price: 42, image: image('photo-1518977676601-b53f82aba655'), emoji: '🧅' },
  { id: 'spinach', name: 'Baby Spinach', detail: '200 g · Farm fresh', category: 'Vegetables', price: 35, image: image('photo-1576045057995-568f588f82fb'), emoji: '🥬' },
  { id: 'milk', name: 'Amul Taaza Milk', detail: '500 ml · Toned milk', category: 'Dairy & Eggs', price: 29, image: image('photo-1563636619-e9143da7973b'), emoji: '🥛', tag: 'Daily pick' },
  { id: 'curd', name: 'Mother Dairy Curd', detail: '400 g · Creamy & fresh', category: 'Dairy & Eggs', price: 38, image: image('photo-1488477181946-6428a0291777'), emoji: '🥣' },
  { id: 'eggs', name: 'Farm Fresh Eggs', detail: '6 pcs · Protein packed', category: 'Dairy & Eggs', price: 54, image: image('photo-1506976785307-8732e854ad03'), emoji: '🥚' },
  { id: 'paneer', name: 'Malai Paneer', detail: '200 g · Soft & fresh', category: 'Dairy & Eggs', price: 89, image: image('photo-1631452180519-c014fe946bc7'), emoji: '🧀' },
  { id: 'butter', name: 'Amul Butter', detail: '100 g · Salted', category: 'Dairy & Eggs', price: 58, image: image('photo-1589985270826-4b7bb135bc9d'), emoji: '🧈' },
  { id: 'chips', name: "Lay's Classic Chips", detail: '52 g · Simply irresistible', category: 'Snacks', price: 20, image: image('photo-1566478989037-eec170784d0b'), emoji: '🍟' },
  { id: 'biscuits', name: 'Good Day Cookies', detail: '120 g · Cashew delight', category: 'Snacks', price: 35, image: image('photo-1558961363-fa8fdf82db35'), emoji: '🍪' },
  { id: 'maggi', name: 'Maggi Masala Noodles', detail: '2-pack · Ready in 2 mins', category: 'Snacks', price: 28, image: image('photo-1612929633738-8fe44f7ec841'), emoji: '🍜', tag: 'Quick fix' },
  { id: 'coke', name: 'Coca-Cola', detail: '750 ml · Chilled favourite', category: 'Beverages', price: 40, image: image('photo-1554866585-cd94860890b7'), emoji: '🥤' },
  { id: 'juice', name: 'Real Orange Juice', detail: '1 L · 100% goodness', category: 'Beverages', price: 110, image: image('photo-1600271886742-f049cd451bba'), emoji: '🧃' },
  { id: 'bread', name: 'Harvest Brown Bread', detail: '400 g · Whole wheat', category: 'Bakery', price: 45, image: image('photo-1509440159596-0249088772ff'), emoji: '🍞' },
  { id: 'atta', name: 'Aashirvaad Atta', detail: '1 kg · Whole wheat', category: 'Household Essentials', price: 68, image: image('photo-1627485937980-221c88ac04f9'), emoji: '🌾' },
  { id: 'rice', name: 'India Gate Basmati Rice', detail: '1 kg · Classic everyday', category: 'Household Essentials', price: 115, image: image('photo-1586201375761-83865001e31c'), emoji: '🍚' },
  { id: 'shampoo', name: 'Daily Nourish Shampoo', detail: '180 ml · Gentle care', category: 'Personal Care', price: 149, image: image('photo-1608248543803-ba4f8c70ae0b'), emoji: '🧴' },
  { id: 'tissues', name: 'Soft Touch Tissues', detail: '1 pack · 100 pulls', category: 'Household Essentials', price: 75, image: image('photo-1583947215259-38e31be8751f'), emoji: '🧻' },
];
