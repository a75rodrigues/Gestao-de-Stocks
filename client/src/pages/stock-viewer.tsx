import { useState, useEffect, useRef } from 'react';
import { Upload, Search, Package, X, RefreshCw, ArrowUp } from 'lucide-react';
import * as XLSX from 'xlsx';

interface StockData {
  HSJ: number;
  HDE: number;
  HCC: number;
  MAC: number;
  HPL: number;
}

interface Product {
  codigo: string;
  artigo: string;
  stocks: StockData;
  ideais: StockData;
  pc_pen: number;
  enc_pen: number;
  eos: number;
}

interface StoredData {
  products: Product[];
  lastUpdate: string;
}

type StockStatus = 'empty' | 'critical' | 'warning' | 'low' | 'ok';

export default function StockViewer() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [password, setPassword] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  const warehouses = [
    { code: 'HSJ' as keyof StockData, stockCol: 'E', idealCol: 'F', name: 'HSJ' },
    { code: 'HDE' as keyof StockData, stockCol: 'G', idealCol: 'H', name: 'HDE' },
    { code: 'HCC' as keyof StockData, stockCol: 'I', idealCol: 'J', name: 'HCC' },
    { code: 'MAC' as keyof StockData, stockCol: 'K', idealCol: 'L', name: 'MAC' },
    { code: 'HPL' as keyof StockData, stockCol: 'O', idealCol: 'P', name: 'HPL' }
  ];

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node) &&
          searchInputRef.current && !searchInputRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredProducts(products);
      setSuggestions([]);
      setShowSuggestions(false);
    } else {
      const terms = searchTerm.toLowerCase().split(' ').filter(t => t.length > 0);
      const filtered = products.filter(p => {
        const codigo = String(p.codigo || '').toLowerCase();
        const artigo = String(p.artigo || '').toLowerCase();
        const fullText = codigo + ' ' + artigo;
        return terms.every(term => fullText.includes(term));
      });
      setFilteredProducts(filtered);
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0 && searchTerm.length > 0);
    }
  }, [searchTerm, products]);

  const loadData = async () => {
    try {
      const storedData = localStorage.getItem('stockData');
      if (storedData) {
        const data: StoredData = JSON.parse(storedData);
        setProducts(data.products);
        setFilteredProducts(data.products);
        setLastUpdate(data.lastUpdate);
      }
    } catch (error) {
      console.log('Sem dados guardados');
    }
    setLoading(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setPendingFile(file);
    setShowPasswordModal(true);
    e.target.value = '';
  };

  const processFileUpload = async () => {
    const uploadPassword = import.meta.env.VITE_UPLOAD_PASSWORD || 'admin123';
    
    if (password !== uploadPassword) {
      alert('Senha incorreta!');
      setPassword('');
      return;
    }

    const file = pendingFile;
    setShowPasswordModal(false);
    setPassword('');
    setPendingFile(null);

    if (!file) return;

    setLoading(true);
    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        if (!event.target?.result) return;
        
        const data = new Uint8Array(event.target.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 'A', defval: 0 }) as any[];

        const processedProducts: Product[] = jsonData.slice(1).map((row: any) => ({
          codigo: String(row.A || ''),
          artigo: String(row.B || ''),
          stocks: {
            HSJ: parseFloat(row.E) || 0,
            HDE: parseFloat(row.G) || 0,
            HCC: parseFloat(row.I) || 0,
            MAC: parseFloat(row.K) || 0,
            HPL: parseFloat(row.O) || 0
          },
          ideais: {
            HSJ: parseFloat(row.F) || 0,
            HDE: parseFloat(row.H) || 0,
            HCC: parseFloat(row.J) || 0,
            MAC: parseFloat(row.L) || 0,
            HPL: parseFloat(row.P) || 0
          },
          pc_pen: parseFloat(row.Q) || 0,
          enc_pen: parseFloat(row.R) || 0,
          eos: parseFloat(row.S) || 0
        })).filter(p => p.codigo);

        const newData: StoredData = {
          products: processedProducts,
          lastUpdate: new Date().toISOString()
        };

        localStorage.setItem('stockData', JSON.stringify(newData));
        setProducts(processedProducts);
        setFilteredProducts(processedProducts);
        setLastUpdate(newData.lastUpdate);
      } catch (error) {
        alert('Erro ao processar ficheiro: ' + (error as Error).message);
      }
      setLoading(false);
    };

    reader.readAsArrayBuffer(file);
  };

  const getStockStatus = (stock: number, ideal: number): StockStatus => {
    if (stock === 0 && ideal > 0) return 'critical';
    if (stock === 0) return 'empty';
    if (stock < ideal * 0.25) return 'critical';
    if (stock < ideal * 0.5) return 'warning';
    if (stock < ideal) return 'low';
    return 'ok';
  };

  const getStatusColor = (status: StockStatus): string => {
    switch(status) {
      case 'empty': return 'bg-gray-100 text-gray-800';
      case 'critical': return 'bg-red-100 text-red-800';
      case 'warning': return 'bg-orange-100 text-orange-800';
      case 'low': return 'bg-yellow-100 text-yellow-800';
      case 'ok': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectSuggestion = (product: Product) => {
    setSearchTerm('');
    setShowSuggestions(false);
    setSuggestions([]);
    setShowSearch(false);
    setTimeout(() => {
      const element = document.getElementById(`product-${product.codigo}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.classList.add('ring-4', 'ring-blue-400');
        setTimeout(() => {
          element.classList.remove('ring-4', 'ring-blue-400');
        }, 2000);
      }
    }, 100);
  };

  if (loading && products.length === 0) {
    return (
      <div className="flex items-center justify-center p-4 bg-gray-50" style={{ width: '100vw', height: '100vh' }}>
        <div className="text-center">
          <RefreshCw className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">A carregar...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ paddingTop: showSearch ? '105px' : '60px' }}>
      <div className="bg-blue-600 text-white fixed top-0 left-0 right-0 z-30 shadow-lg" style={{ position: 'fixed', width: '100%' }}>
        <div className="px-3 py-2">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 flex-shrink-0">
              <Package className="w-4 h-4" />
              <h1 className="text-sm font-bold whitespace-nowrap">Gestão Stocks</h1>
            </div>
            
            <div className="flex items-center gap-2 flex-shrink min-w-0">
              <span className="text-xs font-bold whitespace-nowrap">{filteredProducts.length}/{products.length}</span>
              {lastUpdate && (
                <span className="text-xs opacity-90 truncate">
                  {new Date(lastUpdate).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSearch(!showSearch)}
                className="bg-blue-700 p-1.5 rounded active:bg-blue-800 transition"
                data-testid="button-toggle-search"
              >
                <Search className="w-4 h-4" />
              </button>
              
              <label className="bg-white text-blue-600 py-1 px-3 rounded text-xs font-semibold cursor-pointer active:bg-gray-100 transition whitespace-nowrap">
                <Upload className="w-3 h-3 inline mr-1" />
                Excel
                <input 
                  type="file" 
                  accept=".xlsx,.xls" 
                  onChange={handleFileUpload}
                  className="hidden"
                  data-testid="input-file-upload"
                />
              </label>
            </div>
          </div>

          {showSearch && (
            <div className="mb-2">
              <div className="relative">
                <Search className="absolute left-2 top-2 w-4 h-4 text-gray-400 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  placeholder="Pesquisar..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onFocus={() => searchTerm && setShowSuggestions(true)}
                  autoFocus
                  style={{ WebkitAppearance: 'none' }}
                  className="w-full pl-8 pr-8 py-1.5 border-0 rounded text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-300"
                  data-testid="input-search"
                />
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    setSearchTerm('');
                    setShowSuggestions(false);
                    if (searchInputRef.current) {
                      searchInputRef.current.focus();
                    }
                  }}
                  className="absolute right-2 top-2 text-gray-400 hover:text-gray-600 active:text-gray-800"
                  type="button"
                  data-testid="button-clear-search"
                >
                  <X className="w-4 h-4" />
                </button>
                
                {showSuggestions && suggestions.length > 0 && (
                  <div 
                    ref={suggestionsRef}
                    className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-xl max-h-96 overflow-y-auto z-50"
                    data-testid="list-suggestions"
                  >
                    {suggestions.map((product, idx) => (
                      <div
                        key={idx}
                        onClick={() => selectSuggestion(product)}
                        className="px-3 py-2 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-0"
                        data-testid={`suggestion-${idx}`}
                      >
                        <div className="font-semibold text-sm text-gray-800">{product.codigo}</div>
                        <div className="text-xs text-gray-600 truncate">{product.artigo}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div ref={listRef} className="bg-gray-50" style={{ width: '100%' }}>
        {filteredProducts.length === 0 ? (
          <div className="text-center py-12 px-4">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg" data-testid="text-empty-state">
              {products.length === 0 ? 'Carregue um ficheiro Excel para começar' : 'Nenhum produto encontrado'}
            </p>
          </div>
        ) : (
          <div className="px-4 pb-20">
            {filteredProducts.map((product, idx) => {
              const totalStock = Object.values(product.stocks).reduce((a, b) => a + b, 0);
              const totalIdeal = Object.values(product.ideais).reduce((a, b) => a + b, 0);
              const totalStatus = getStockStatus(totalStock, totalIdeal);

              return (
                <div 
                  key={`product-${idx}`}
                  id={`product-${product.codigo}`}
                  className="bg-white rounded-lg shadow-md overflow-hidden cursor-pointer active:shadow-lg transition mb-4"
                  onClick={() => setSelectedProduct(product)}
                  data-testid={`card-product-${idx}`}
                >
                  <div className="bg-gray-100 p-2 border-b">
                    <div className="flex justify-between items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <div className="font-bold text-gray-800 text-sm" data-testid={`text-codigo-${idx}`}>{product.codigo}</div>
                          <div className={`flex gap-3 text-xs px-2 py-1 rounded ${getStatusColor(totalStatus)}`}>
                            <div>
                              <span className="font-semibold">Total: </span>
                              <span className="font-bold">{totalStock}</span>
                            </div>
                            <div>
                              <span className="font-semibold">PE: </span>
                              <span className="font-bold">{totalIdeal}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-xs text-gray-600 line-clamp-1">{product.artigo}</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-2">
                    <div className="grid grid-cols-5 gap-1.5 mb-2">
                      {warehouses.map(wh => {
                        const stock = product.stocks[wh.code];
                        const ideal = product.ideais[wh.code];
                        const status = getStockStatus(stock, ideal);
                        
                        return (
                          <div key={wh.code} className="text-center">
                            <div className="text-xs font-semibold text-gray-600 mb-0.5">{wh.name}</div>
                            <div className={`rounded px-1 py-1.5 ${getStatusColor(status)}`}>
                              <div className="text-xs font-semibold">Stock</div>
                              <div className="text-sm font-bold">{stock}</div>
                              <div className="text-xs font-semibold mt-0.5">PE</div>
                              <div className="text-xs">{ideal}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    
                    <div className="grid grid-cols-3 gap-1.5 mt-2">
                      <div className="bg-blue-50 p-1.5 rounded text-center border border-blue-200">
                        <div className="text-xs text-gray-600">PC Pend.</div>
                        <div className="text-sm font-bold text-blue-600">{product.pc_pen}</div>
                      </div>
                      <div className="bg-orange-50 p-1.5 rounded text-center border border-orange-200">
                        <div className="text-xs text-gray-600">Enc. Pend.</div>
                        <div className="text-sm font-bold text-orange-600">{product.enc_pen}</div>
                      </div>
                      <div className="bg-purple-50 p-1.5 rounded text-center border border-purple-200">
                        <div className="text-xs text-gray-600">EO'S</div>
                        <div className="text-sm font-bold text-purple-600">{product.eos}</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-24 right-6 bg-blue-600 text-white p-3 rounded-full shadow-lg active:bg-blue-700 transition z-20"
          aria-label="Voltar ao topo"
          data-testid="button-scroll-top"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

      {selectedProduct && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedProduct(null)}
          data-testid="modal-product-details"
        >
          <div 
            className="bg-white w-full sm:max-w-2xl sm:rounded-lg overflow-y-auto"
            style={{ maxHeight: '90vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-blue-600 text-white p-4 flex justify-between items-start z-10">
              <div className="flex-1">
                <h2 className="text-xl font-bold">{selectedProduct.codigo}</h2>
                <p className="text-sm mt-1">{selectedProduct.artigo}</p>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="p-2 hover:bg-blue-700 rounded-lg active:bg-blue-800 transition ml-2"
                data-testid="button-close-modal"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4">
              <div className="mb-6">
                <h3 className="font-bold text-gray-700 mb-3 text-lg">Stock Total</h3>
                <div className={`p-4 rounded-lg ${getStatusColor(getStockStatus(
                  Object.values(selectedProduct.stocks).reduce((a, b) => a + b, 0),
                  Object.values(selectedProduct.ideais).reduce((a, b) => a + b, 0)
                ))}`}>
                  <div className="flex justify-around items-center">
                    <div className="text-center">
                      <div className="text-sm font-semibold">Stock Atual</div>
                      <div className="text-3xl font-bold">
                        {Object.values(selectedProduct.stocks).reduce((a, b) => a + b, 0)}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-semibold">Ponto de Encomenda</div>
                      <div className="text-3xl font-bold">
                        {Object.values(selectedProduct.ideais).reduce((a, b) => a + b, 0)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="font-bold text-gray-700 mb-3 text-lg">Stock por Armazém</h3>
                <div className="space-y-3">
                  {warehouses.map(wh => {
                    const stock = selectedProduct.stocks[wh.code];
                    const ideal = selectedProduct.ideais[wh.code];
                    const status = getStockStatus(stock, ideal);
                    
                    return (
                      <div key={wh.code} className={`p-3 rounded-lg ${getStatusColor(status)}`}>
                        <div className="flex justify-between items-center">
                          <div className="font-bold text-lg">{wh.name}</div>
                          <div className="flex gap-6">
                            <div className="text-center">
                              <div className="text-xs font-semibold">Stock</div>
                              <div className="text-xl font-bold">{stock}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs font-semibold">PE</div>
                              <div className="text-xl font-bold">{ideal}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-bold text-gray-700 mb-3 text-lg">Informações Adicionais</h3>
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-blue-50 p-3 rounded-lg text-center border border-blue-200">
                    <div className="text-xs text-gray-600 mb-1">PC Pendente</div>
                    <div className="text-xl font-bold text-blue-600">{selectedProduct.pc_pen}</div>
                  </div>
                  <div className="bg-orange-50 p-3 rounded-lg text-center border border-orange-200">
                    <div className="text-xs text-gray-600 mb-1">Enc. Pendente</div>
                    <div className="text-xl font-bold text-orange-600">{selectedProduct.enc_pen}</div>
                  </div>
                  <div className="bg-purple-50 p-3 rounded-lg text-center border border-purple-200">
                    <div className="text-xs text-gray-600 mb-1">EO'S</div>
                    <div className="text-xl font-bold text-purple-600">{selectedProduct.eos}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPasswordModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={() => {
            setShowPasswordModal(false);
            setPassword('');
            setPendingFile(null);
          }}
          data-testid="modal-password"
        >
          <div 
            className="bg-white rounded-lg p-6 max-w-sm w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-gray-800 mb-4">Autenticação Necessária</h3>
            <p className="text-sm text-gray-600 mb-4">Introduza a senha para carregar novos dados:</p>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && processFileUpload()}
              placeholder="Senha"
              autoFocus
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
              data-testid="input-password"
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowPasswordModal(false);
                  setPassword('');
                  setPendingFile(null);
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition"
                data-testid="button-cancel-password"
              >
                Cancelar
              </button>
              <button
                onClick={processFileUpload}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                data-testid="button-confirm-password"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
