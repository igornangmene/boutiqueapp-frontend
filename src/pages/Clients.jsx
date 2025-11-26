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
  DollarSign,
  Phone,
  Calendar,
  X
} from 'lucide-react';
import { saleService } from '../services/api';

const Clients = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [montantPaiement, setMontantPaiement] = useState('');
  const [stats, setStats] = useState({
    totalDettes: 0,
    nombreClients: 0
  });

  const boutiqueId = JSON.parse(localStorage.getItem('user'))?.boutique?.id;

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      setLoading(true);
      const response = await saleService.getAll(boutiqueId);
      const allSales = response.data;

      // Grouper les ventes par client avec dettes
      const clientsMap = new Map();

      allSales.forEach(sale => {
        if (parseFloat(sale.montantDette) > 0) {
          const clientName = sale.clientNom;
          
          if (clientsMap.has(clientName)) {
            const existing = clientsMap.get(clientName);
            existing.montantDette += parseFloat(sale.montantDette);
            existing.ventes.push(sale);
          } else {
            clientsMap.set(clientName, {
              id: sale.id,
              nom: clientName,
              telephone: '+237 6XX XX XX XX',
              montantDette: parseFloat(sale.montantDette),
              dateCreation: sale.createdAt,
              ventes: [sale]
            });
          }
        }
      });

      const clientsList = Array.from(clientsMap.values());
      setClients(clientsList);

      // Calculer les stats
      const totalDettes = clientsList.reduce((sum, client) => sum + client.montantDette, 0);
      setStats({
        totalDettes: totalDettes,
        nombreClients: clientsList.length
      });

    } catch (error) {
      console.error('Erreur chargement clients:', error);
      alert('Erreur lors du chargement des clients');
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
    { label: 'Point de vente', path: '/vente', icon: ShoppingCart },
    { label: 'Gestion stock', path: '/stock', icon: Package },
    { label: 'Clients & Dettes', path: '/clients', icon: Users, active: true }
  ];

  const filteredClients = clients.filter(client =>
    client.nom.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handlePayment = async () => {
    if (!montantPaiement || parseFloat(montantPaiement) <= 0) {
      alert('Veuillez entrer un montant valide');
      return;
    }

    const montant = parseFloat(montantPaiement);
    
    if (montant > selectedClient.montantDette) {
      alert('Le montant ne peut pas dépasser la dette');
      return;
    }

    try {
      // Pour simplifier, on paie la première vente avec dette du client
      const venteAPayer = selectedClient.ventes[0];
      
      await saleService.payDebt(venteAPayer.id, montant);
      
      alert(`Paiement de ${montant.toLocaleString()} FCFA enregistré avec succès !`);
      
      // Recharger les clients pour afficher les nouvelles données
      await loadClients();
      
      setMontantPaiement('');
      setShowPaymentModal(false);
      setSelectedClient(null);
      
    } catch (error) {
      console.error('Erreur paiement dette:', error);
      alert('Erreur lors de l\'enregistrement du paiement');
    }
  };

  const openPaymentModal = (client) => {
    setSelectedClient(client);
    setMontantPaiement('');
    setShowPaymentModal(true);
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
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-gray-800">Clients & Dettes</h2>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total dettes</p>
                <p className="text-3xl font-bold text-red-600">
                  {stats.totalDettes.toLocaleString()} FCFA
                </p>
              </div>
              <div className="bg-red-100 p-3 rounded-full">
                <DollarSign className="text-red-600" size={24} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Recouvrements mois</p>
                <p className="text-3xl font-bold text-green-600">
                  0 FCFA
                </p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <TrendingUp className="text-green-600" size={24} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Clients avec dettes</p>
                <p className="text-3xl font-bold text-blue-600">
                  {stats.nombreClients}
                </p>
              </div>
              <div className="bg-blue-100 p-3 rounded-full">
                <Users className="text-blue-600" size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Barre de recherche */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher un client..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Liste des clients */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-4 border-b bg-gray-50">
            <h3 className="text-xl font-bold text-gray-800">Clients avec dettes actives</h3>
          </div>
          
          <div className="divide-y divide-gray-200">
            {filteredClients.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Users size={48} className="mx-auto mb-4 text-gray-300" />
                <p>Aucun client avec dette</p>
              </div>
            ) : (
              filteredClients.map((client) => (
                <div key={client.id} className="p-6 hover:bg-gray-50 transition">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start gap-3">
                        <div className="bg-blue-100 p-3 rounded-full">
                          <Users className="text-blue-600" size={24} />
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-800 text-lg">{client.nom}</h4>
                          <div className="flex flex-col gap-1 mt-2">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Phone size={16} />
                              <span>{client.telephone}</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Calendar size={16} />
                              <span>Depuis: {new Date(client.dateCreation).toLocaleDateString('fr-FR')}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Historique des ventes avec dettes */}
                      <div className="mt-4 ml-14 bg-gray-50 p-3 rounded-lg">
                        <p className="text-xs font-semibold text-gray-600 mb-2">Ventes avec dettes:</p>
                        {client.ventes.map((vente, index) => (
                          <div key={index} className="text-xs text-gray-600 mb-1">
                            • {new Date(vente.createdAt).toLocaleDateString('fr-FR')} - Vente #{vente.numero} ({parseFloat(vente.montantDette).toLocaleString()} FCFA)
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-sm text-gray-600 mb-1">Dette totale</p>
                      <p className="font-bold text-red-600 text-2xl mb-4">
                        {client.montantDette.toLocaleString()} FCFA
                      </p>
                      <button
                        onClick={() => openPaymentModal(client)}
                        className="bg-green-600 text-white px-6 py-2 rounded-lg text-sm font-semibold hover:bg-green-700 transition flex items-center gap-2 w-full md:w-auto justify-center"
                      >
                        <DollarSign size={18} />
                        Encaisser
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal Paiement */}
      {showPaymentModal && selectedClient && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-md">
            <div className="flex justify-between items-center p-6 border-b">
              <h3 className="text-2xl font-bold text-gray-800">Encaisser un paiement</h3>
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setSelectedClient(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Client</p>
                <p className="font-bold text-gray-800 text-lg">{selectedClient.nom}</p>
                <p className="text-sm text-gray-600 mt-1">{selectedClient.telephone}</p>
              </div>

              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Dette actuelle</p>
                <p className="font-bold text-red-600 text-2xl">
                  {selectedClient.montantDette.toLocaleString()} FCFA
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Montant du paiement *
                </label>
                <input
                  type="number"
                  value={montantPaiement}
                  onChange={(e) => setMontantPaiement(e.target.value)}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="0"
                  max={selectedClient.montantDette}
                />
              </div>

              {montantPaiement && parseFloat(montantPaiement) > 0 && parseFloat(montantPaiement) <= selectedClient.montantDette && (
                <div className="bg-green-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">Dette restante après paiement</p>
                  <p className="font-bold text-green-600 text-xl">
                    {(selectedClient.montantDette - parseFloat(montantPaiement)).toLocaleString()} FCFA
                  </p>
                </div>
              )}
            </div>

            <div className="p-6 border-t flex gap-3">
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setSelectedClient(null);
                }}
                className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
              >
                Annuler
              </button>
              <button
                onClick={handlePayment}
                className="flex-1 bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Clients;