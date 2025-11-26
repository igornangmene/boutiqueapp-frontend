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
  DollarSign,
  AlertCircle,
  Bell
} from 'lucide-react';
import { productService, saleService } from '../services/api';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    ventesJour: { nombre: 0, montant: 0 },
    produitsStock: { total: 0, alertes: 0 },
    clientsDettes: { nombre: 0, montant: 0 },
    ventesMois: { montant: 0 }
  });

  const [recentSales, setRecentSales] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const boutiqueId = JSON.parse(localStorage.getItem('user'))?.boutique?.id;

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // Charger les statistiques de ventes
      const statsResponse = await saleService.getStats(boutiqueId);
      const statsData = statsResponse.data;

      // Charger tous les produits
      const productsResponse = await productService.getAll(boutiqueId);
      const products = productsResponse.data;

      // Charger les alertes de stock
      const alertsResponse = await productService.getLowStock(boutiqueId);
      const alerts = alertsResponse.data;

      // Charger les ventes récentes
      const salesResponse = await saleService.getAll(boutiqueId);
      const allSales = salesResponse.data;

      // Prendre les 4 dernières ventes
      const recent = allSales.slice(0, 4).map(sale => ({
        id: sale.numero,
        client: sale.clientNom,
        montant: parseFloat(sale.montantTotal),
        heure: new Date(sale.createdAt).toLocaleTimeString('fr-FR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        })
      }));

      setStats({
        ventesJour: {
          nombre: statsData.ventesJour.nombre,
          montant: parseFloat(statsData.ventesJour.montant || 0)
        },
        produitsStock: {
          total: products.length,
          alertes: alerts.length
        },
        clientsDettes: {
          nombre: statsData.dettes.nombre,
          montant: parseFloat(statsData.dettes.montant || 0)
        },
        ventesMois: {
          montant: parseFloat(statsData.ventesMois.montant || 0)
        }
      });

      setRecentSales(recent);
      setLowStockProducts(alerts.slice(0, 3));

    } catch (error) {
      console.error('Erreur chargement dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { label: 'Tableau de bord', path: '/dashboard', icon: TrendingUp, active: true },
    { label: 'Point de vente', path: '/vente', icon: ShoppingCart },
    { label: 'Gestion stock', path: '/stock', icon: Package },
    { label: 'Clients & Dettes', path: '/clients', icon: Users }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Chargement du tableau de bord...</div>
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
        {/* Cartes de statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {/* Ventes du jour */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Ventes du jour</p>
                <p className="text-2xl font-bold text-gray-800">
                  {stats.ventesJour.montant.toLocaleString()} FCFA
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {stats.ventesJour.nombre} ventes
                </p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <DollarSign className="text-green-600" size={24} />
              </div>
            </div>
          </div>

          {/* Produits en stock */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Produits en stock</p>
                <p className="text-2xl font-bold text-gray-800">
                  {stats.produitsStock.total}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Produits différents
                </p>
              </div>
              <div className="bg-blue-100 p-3 rounded-full">
                <Package className="text-blue-600" size={24} />
              </div>
            </div>
          </div>

          {/* Alertes stock */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Alertes stock</p>
                <p className="text-2xl font-bold text-gray-800">
                  {stats.produitsStock.alertes}
                </p>
                <p className="text-sm text-red-500 mt-1">
                  Produits à réapprovisionner
                </p>
              </div>
              <div className="bg-red-100 p-3 rounded-full">
                <AlertCircle className="text-red-600" size={24} />
              </div>
            </div>
          </div>

          {/* Clients avec dettes */}
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-yellow-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Dettes clients</p>
                <p className="text-2xl font-bold text-gray-800">
                  {stats.clientsDettes.montant.toLocaleString()} FCFA
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {stats.clientsDettes.nombre} clients
                </p>
              </div>
              <div className="bg-yellow-100 p-3 rounded-full">
                <Users className="text-yellow-600" size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Section en deux colonnes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Ventes récentes */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold text-gray-800">Ventes récentes</h2>
            </div>
            <div className="p-6">
              {recentSales.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Aucune vente aujourd'hui</p>
              ) : (
                <div className="space-y-3">
                  {recentSales.map((sale) => (
                    <div 
                      key={sale.id} 
                      className="flex justify-between items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                    >
                      <div>
                        <p className="font-semibold text-gray-800">{sale.client}</p>
                        <p className="text-sm text-gray-600">#{sale.id} • {sale.heure}</p>
                      </div>
                      <p className="font-bold text-green-600">
                        {sale.montant.toLocaleString()} FCFA
                      </p>
                    </div>
                  ))}
                </div>
              )}
              <button 
                onClick={() => navigate('/vente')}
                className="w-full mt-4 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                Nouvelle vente
              </button>
            </div>
          </div>

          {/* Alertes stock faible */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">Alertes stock faible</h2>
              <Bell className="text-red-500" size={24} />
            </div>
            <div className="p-6">
              {lowStockProducts.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Aucune alerte de stock</p>
              ) : (
                <div className="space-y-3">
                  {lowStockProducts.map((product) => (
                    <div 
                      key={product.id}
                      className="flex justify-between items-center p-4 bg-red-50 rounded-lg border-l-4 border-red-500"
                    >
                      <div>
                        <p className="font-semibold text-gray-800">{product.nom}</p>
                        <p className="text-sm text-gray-600">Min: {product.stockMin} unités</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-red-600">{product.stock} restants</p>
                        <p className="text-xs text-red-500">URGENT</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <button 
                onClick={() => navigate('/stock')}
                className="w-full mt-4 bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 transition"
              >
                Gérer le stock
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;