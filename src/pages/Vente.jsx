import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  LogOut, 
  Store, 
  Package, 
  ShoppingCart, 
  Users, 
  TrendingUp,
  Search,
  Plus,
  Minus,
  Trash2,
  Printer
} from 'lucide-react';
import { productService, saleService } from '../services/api';

const Vente = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState([]);
  const [clientNom, setClientNom] = useState('');
  const [montantRecu, setMontantRecu] = useState('');
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastSale, setLastSale] = useState(null);

  const boutiqueId = JSON.parse(localStorage.getItem('user'))?.boutique?.id;

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const response = await productService.getAll(boutiqueId);
      setProducts(response.data);
    } catch (error) {
      console.error('Erreur chargement produits:', error);
      alert('Erreur lors du chargement des produits');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { label: 'Tableau de bord', path: '/dashboard', icon: TrendingUp },
    { label: 'Point de vente', path: '/vente', icon: ShoppingCart, active: true },
    { label: 'Gestion stock', path: '/stock', icon: Package },
    { label: 'Clients & Dettes', path: '/clients', icon: Users }
  ];

  const filteredProducts = products.filter(product =>
    product.nom.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
      if (existingItem.quantite < product.stock) {
        setCart(cart.map(item =>
          item.id === product.id
            ? { ...item, quantite: item.quantite + 1 }
            : item
        ));
      } else {
        alert('Stock insuffisant !');
      }
    } else {
      if (product.stock > 0) {
        setCart([...cart, { ...product, quantite: 1 }]);
      } else {
        alert('Produit en rupture de stock !');
      }
    }
  };

  const updateQuantity = (id, newQuantity) => {
    const product = products.find(p => p.id === id);
    
    if (newQuantity <= 0) {
      removeFromCart(id);
      return;
    }

    if (newQuantity > product.stock) {
      alert('Stock insuffisant !');
      return;
    }

    setCart(cart.map(item =>
      item.id === id ? { ...item, quantite: newQuantity } : item
    ));
  };

  const removeFromCart = (id) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const totalVente = cart.reduce((sum, item) => sum + (parseFloat(item.prix) * item.quantite), 0);
  const monnaie = montantRecu ? parseFloat(montantRecu) - totalVente : 0;

 const handleValidate = async () => {
  if (cart.length === 0) {
    alert('Le panier est vide !');
    return;
  }

  const montantPaye = montantRecu ? parseFloat(montantRecu) : 0;
  const total = totalVente;
  const montantDette = parseFloat((total - montantPaye).toFixed(2));

  try {
    const saleData = {
      boutiqueId: boutiqueId,
      clientNom: clientNom || 'Client Cash',
      items: cart.map(item => ({
        productId: item.id,
        nom: item.nom,
        prix: parseFloat(item.prix),
        quantite: item.quantite
      })),
      montantPaye: montantPaye
    };

    const response = await saleService.create(saleData);
    const createdSale = response.data;

    const sale = {
      numero: createdSale.numero,
      date: new Date().toLocaleString('fr-FR'),
      client: createdSale.clientNom,
      items: cart,
      total: total,
      montantRecu: montantPaye,
      monnaie: montantPaye > total ? (montantPaye - total) : 0
    };

    setLastSale(sale);
    setShowReceipt(true);

    if (montantDette > 0) {
      alert(`Vente enregistrée avec une dette de ${montantDette.toLocaleString()} FCFA.`);
    } else {
      alert('Vente enregistrée avec succès.');
    }

    await loadProducts();

    setCart([]);
    setClientNom('');
    setMontantRecu('');

  } catch (error) {
    console.error('Erreur création vente:', error);
    alert('Erreur lors de l\'enregistrement de la vente');
  }
};

  const resetSale = () => {
    setCart([]);
    setClientNom('');
    setMontantRecu('');
    setShowReceipt(false);
    setLastSale(null);
  };

  const printReceipt = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-blue-600 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Store size={32} />
            <div>
              <h1 className="text-2xl font-bold">BoutiqueApp</h1>
              <p className="text-sm text-blue-100">Boutique Chez {user?.nom || 'Vous'}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg transition"
          >
            <LogOut size={18} />
            Déconnexion
          </button>
        </div>

        {/* Menu de navigation */}
        <div className="bg-blue-700">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex gap-2 overflow-x-auto">
              {menuItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`flex items-center gap-2 px-4 py-3 whitespace-nowrap transition ${
                    item.active 
                      ? 'bg-blue-800 border-b-4 border-white' 
                      : 'hover:bg-blue-600'
                  }`}
                >
                  <item.icon size={20} />
                  <span className="font-semibold">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Contenu principal */}
      <div className="max-w-7xl mx-auto p-6">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Point de vente</h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Section Produits */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher un produit..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
              {filteredProducts.length === 0 ? (
                <div className="col-span-3 text-center py-8 text-gray-500">
                  <Package size={48} className="mx-auto mb-4 text-gray-300" />
                  <p>Aucun produit disponible</p>
                </div>
              ) : (
                filteredProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    disabled={product.stock === 0}
                    className={`p-4 border-2 rounded-lg text-left transition ${
                      product.stock === 0 
                        ? 'border-gray-200 bg-gray-50 cursor-not-allowed' 
                        : 'border-gray-200 hover:border-blue-500 hover:bg-blue-50'
                    }`}
                  >
                    <p className="font-semibold text-gray-800">{product.nom}</p>
                    <p className="text-lg font-bold text-blue-600 mt-1">
                      {parseFloat(product.prix).toLocaleString()} FCFA
                    </p>
                    <p className={`text-xs mt-2 ${product.stock < 10 ? 'text-red-500' : 'text-gray-500'}`}>
                      Stock: {product.stock}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Section Panier */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-bold mb-4 text-gray-800">Panier</h3>

            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Nom du client (optionnel)
              </label>
              <input
                type="text"
                value={clientNom}
                onChange={(e) => setClientNom(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Client Cash"
              />
            </div>

            <div className="space-y-2 mb-6 max-h-64 overflow-y-auto">
              {cart.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Panier vide</p>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="bg-gray-50 p-3 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-semibold text-gray-800 text-sm">{item.nom}</p>
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantite - 1)}
                          className="bg-gray-200 hover:bg-gray-300 p-1 rounded"
                        >
                          <Minus size={16} />
                        </button>
                        <span className="font-bold text-gray-800 w-8 text-center">{item.quantite}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantite + 1)}
                          className="bg-gray-200 hover:bg-gray-300 p-1 rounded"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                      <p className="font-bold text-gray-800">
                        {(parseFloat(item.prix) * item.quantite).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t pt-4 space-y-4">
              <div className="flex justify-between items-center text-lg">
                <span className="font-semibold text-gray-700">Total:</span>
                <span className="font-bold text-2xl text-green-600">
                  {totalVente.toLocaleString()} FCFA
                </span>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Montant reçu
                </label>
                <input
                  type="number"
                  value={montantRecu}
                  onChange={(e) => setMontantRecu(e.target.value)}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="0"
                />
              </div>

              {montantRecu && parseFloat(montantRecu) >= totalVente && (
                <div className="bg-blue-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-700">Monnaie à rendre:</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {monnaie.toLocaleString()} FCFA
                  </p>
                </div>
              )}

              <button
                onClick={handleValidate}
                disabled={cart.length === 0}
                className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
              >
                <Printer size={20} />
                Valider & Imprimer
              </button>

              <button
                onClick={() => setCart([])}
                className="w-full border-2 border-red-500 text-red-500 py-3 rounded-lg font-semibold hover:bg-red-50 transition"
              >
                Vider le panier
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Reçu */}
      {showReceipt && lastSale && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-md">
            <div className="p-6 text-center border-b">
              <h2 className="text-2xl font-bold text-green-600 mb-2">✅ Vente réussie !</h2>
              <p className="text-gray-600">Reçu #{lastSale.numero}</p>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Client</p>
                <p className="font-bold text-gray-800">{lastSale.client}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-2">Articles</p>
                {lastSale.items.map((item, index) => (
                  <div key={index} className="flex justify-between text-sm mb-1">
                    <span>{item.nom} x{item.quantite}</span>
                    <span className="font-semibold">{(parseFloat(item.prix) * item.quantite).toLocaleString()}</span>
                  </div>
                ))}
              </div>

              <div className="bg-green-50 p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="font-semibold">Total:</span>
                  <span className="font-bold text-lg">{lastSale.total.toLocaleString()} FCFA</span>
                </div>
                <div className="flex justify-between">
                  <span>Montant reçu:</span>
                  <span>{lastSale.montantRecu.toLocaleString()} FCFA</span>
                </div>
                <div className="flex justify-between text-green-600">
                  <span className="font-semibold">Monnaie:</span>
                  <span className="font-bold">{lastSale.monnaie.toLocaleString()} FCFA</span>
                </div>
              </div>

              <p className="text-xs text-gray-500 text-center">{lastSale.date}</p>
            </div>

            <div className="p-6 border-t flex gap-3">
              <button
                onClick={printReceipt}
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2"
              >
                <Printer size={18} />
                Imprimer
              </button>
              <button
                onClick={resetSale}
                className="flex-1 bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition"
              >
                Nouvelle vente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Vente;