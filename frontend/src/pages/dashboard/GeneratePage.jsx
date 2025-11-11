import { useState, useEffect } from 'react';
import { Wand2, Upload, X, Image as ImageIcon, Loader2, Download, Share2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { generationService, productService, fabricService, styleService, customerService } from '../../api/services';
import { PLAN_TYPES } from '../../constants';
import { fileToBase64, validateImage } from '../../utils/validators';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';

const GeneratePage = () => {
  const { user, refreshUser } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Form data
  const [customerPhoto, setCustomerPhoto] = useState(null);
  const [customerPhotoPreview, setCustomerPhotoPreview] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedFabric, setSelectedFabric] = useState(null);
  const [selectedStyle, setSelectedStyle] = useState(null);

  // Libraries
  const [products, setProducts] = useState([]);
  const [fabrics, setFabrics] = useState([]);
  const [styles, setStyles] = useState([]);

  // Result
  const [result, setResult] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [showCustomersModal, setShowCustomersModal] = useState(false);
  const [customers, setCustomers] = useState([]);

  const isBasicPlan = user?.plan_type === PLAN_TYPES.BASIC;
  const canUseCustomLibrary = !isBasicPlan;
  const [generationMode, setGenerationMode] = useState(isBasicPlan ? 'product' : 'product');

  useEffect(() => {
    fetchLibraries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.plan_type]);

  const fetchLibraries = async () => {
    setLoading(true);
    try {
      // Always load products
      const productsRes = await productService.getAll({ limit: 50 });
      setProducts(productsRes.data?.products || []);

      // For Pro/Pro Plus, attempt to load fabrics & styles; ignore 403s
      if (!isBasicPlan) {
        try {
          const fabricsRes = await fabricService.getAll({ limit: 50 });
          setFabrics(fabricsRes.data?.fabrics || []);
        } catch (e) {
          if (e?.status !== 403) toast.error('Failed to load fabrics');
        }
        try {
          const stylesRes = await styleService.getAll({ limit: 50 });
          setStyles(stylesRes.data?.styles || []);
        } catch (e) {
          if (e?.status !== 403) toast.error('Failed to load styles');
        }
      } else {
        setFabrics([]);
        setStyles([]);
      }
    } catch (error) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validation = validateImage(file);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    try {
      const base64 = await fileToBase64(file);
      setCustomerPhoto(base64);
      setCustomerPhotoPreview(URL.createObjectURL(file));
      setStep(2);
    } catch (error) {
      toast.error('Failed to process image');
    }
  };

  const handleOpenCustomerLibrary = async () => {
    try {
      const { data } = await customerService.getAll({ limit: 50 });
      const list = data?.customers || [];
      // Always open the modal; show friendly empty state when none
      setCustomers(list);
      setShowCustomersModal(true);
    } catch (error) {
      // Only show an error for real request failures
      toast.error(error?.message || 'Failed to load customers');
    }
  };

  const fetchImageAsBase64 = async (url) => {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleGenerate = async () => {
    if (!customerPhoto) {
      toast.error('Please upload a customer photo');
      return;
    }

    const mode = isBasicPlan ? 'product' : generationMode;
    if (mode === 'product') {
      if (!selectedProduct) {
        toast.error('Please select a product');
        return;
      }
    } else {
      if (!selectedFabric || !selectedStyle) {
        toast.error('Please select fabric and style');
        return;
      }
    }

    if (user?.credits_remaining < 1) {
      toast.error('Insufficient credits');
      return;
    }

    setGenerating(true);

    try {
      const payload = {
        customer_photo_base64: customerPhoto,
      };

      const mode = isBasicPlan ? 'product' : generationMode;
      if (mode === 'product') {
        payload.product_id = selectedProduct.product_id;
      } else {
        payload.fabric_id = selectedFabric.fabric_id;
        payload.style_id = selectedStyle.style_id;
      }

      const { data } = await generationService.generate(payload);

      setResult(data.data);
      setShowResult(true);

      // Refresh user to update credits
      await refreshUser();

      toast.success('Generation successful!');
    } catch (error) {
      toast.error(error.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setCustomerPhoto(null);
    setCustomerPhotoPreview(null);
    setSelectedProduct(null);
    setSelectedFabric(null);
    setSelectedStyle(null);
    setResult(null);
    setShowResult(false);
  };

  const handleDownload = () => {
    if (result?.output_image_url) {
      const link = document.createElement('a');
      link.href = result.output_image_url;
      link.download = 'vton-image.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleCapture = () => {
    if (result?.output_image_url) {
      // Open image in new tab for better viewing
      window.open(result.output_image_url, '_blank');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner size="lg" text="Loading..." />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Generation</h1>
          <p className="text-sm text-gray-600 mt-1">
            Generate realistic suit visualizations for your customers
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs text-gray-500">Credits Remaining</p>
            <p className="text-lg font-bold text-primary-600">{user?.credits_remaining}</p>
          </div>
        </div>
      </div>

      {/* Customers Modal */}
      <Modal isOpen={showCustomersModal} onClose={() => setShowCustomersModal(false)} title="Choose a Customer" size="lg">
        {!customers.length ? (
          <div className="text-center py-8 text-sm text-gray-600">No customers found.</div>
        ) : (
          <div className="grid grid-cols-3 md:grid-cols-4 gap-3 max-h-96 overflow-y-auto">
            {customers.map((c) => (
              <button
                key={c.customer_id}
                className="border border-gray-200 rounded-lg p-2 hover:shadow"
                onClick={async () => {
                  try {
                    if (!c.photo_url) { toast.error('This customer has no photo'); return; }
                    const dataUrl = await fetchImageAsBase64(c.photo_url);
                    setCustomerPhoto(dataUrl);
                    const res = await fetch(c.photo_url); const blob = await res.blob();
                    setCustomerPhotoPreview(URL.createObjectURL(blob));
                    setShowCustomersModal(false);
                    setStep(2);
                  } catch {
                    toast.error('Failed to load customer photo');
                  }
                }}
              >
                <div className="w-full h-24 bg-gray-50 rounded flex items-center justify-center">
                  {c.photo_url ? (
                    <img src={c.photo_url} alt={c.name} className="max-h-24 object-contain rounded" />
                  ) : (
                    <span className="text-xs text-gray-400">No photo</span>
                  )}
                </div>
                <p className="text-xs mt-1 truncate">{c.name || c.phone}</p>
              </button>
            ))}
          </div>
        )}
      </Modal>
      {/* Steps */}
      <div className="flex items-center gap-2 mb-6">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step >= s
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-600'
                }`}
            >
              {s}
            </div>
            {s < 3 && (
              <div
                className={`h-0.5 w-12 ${step > s ? 'bg-primary-600' : 'bg-gray-200'
                  }`}
              />
            )}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left Column - Inputs */}
        <div className="space-y-4">
          {/* Step 1: Upload Photo */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-3">
              Step 1: Upload Customer Photo
            </h3>

            {!customerPhotoPreview ? (
              <div className="space-y-3">
                <label className="block">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-500 cursor-pointer transition-colors">
                    <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-sm font-medium text-gray-900 mb-1">
                      Click to upload customer photo
                    </p>
                    <p className="text-xs text-gray-500">
                      PNG, JPG up to 10MB
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>

                <div className="flex gap-2">
                  <label className="btn btn-outline cursor-pointer">
                    Use Camera
                    <input type="file" accept="image/*" capture="environment" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  <button type="button" className="btn btn-outline" onClick={handleOpenCustomerLibrary}>
                    Choose from Customers
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative">
                <img
                  src={customerPhotoPreview}
                  alt="Customer"
                  className="w-full h-64 object-cover rounded-lg"
                />
                <button
                  onClick={() => {
                    setCustomerPhoto(null);
                    setCustomerPhotoPreview(null);
                    setStep(1);
                  }}
                  className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Step 2: Select Product/Fabric/Style */}
          {step >= 2 && (
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-3">Step 2: Choose Inputs</h3>

              {!isBasicPlan && (
                <div className="flex gap-2 mb-3">
                  <button
                    className={`px-3 py-1.5 text-xs rounded-lg ${generationMode === 'product' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                    onClick={() => setGenerationMode('product')}
                    type="button"
                  >
                    Product Generation
                  </button>
                  <button
                    className={`px-3 py-1.5 text-xs rounded-lg ${generationMode === 'custom' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                    onClick={() => setGenerationMode('custom')}
                    type="button"
                  >
                    Fabric + Style Generation
                  </button>
                </div>
              )}

              {isBasicPlan || generationMode === 'product' ? (
                <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto scrollbar-thin">
                  {products.map((product) => (
                    <button
                      key={product.product_id}
                      onClick={() => {
                        setSelectedProduct(product);
                        setStep(3);
                      }}
                      className={`p-2 border-2 rounded-lg transition-colors ${selectedProduct?.product_id === product.product_id
                          ? 'border-primary-600'
                          : 'border-gray-200 hover:border-gray-300'
                        }`}
                    >
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-20 object-contain rounded bg-gray-50"
                      />
                      <p className="text-xs mt-1 truncate">{product.name}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Fabric Selection */}
                  <div>
                    <label className="label">Select Fabric</label>
                    <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto scrollbar-thin">
                      {fabrics.map((fabric) => (
                        <button
                          key={fabric.fabric_id}
                          onClick={() => setSelectedFabric(fabric)}
                          className={`p-2 border-2 rounded-lg transition-colors ${selectedFabric?.fabric_id === fabric.fabric_id
                              ? 'border-primary-600'
                              : 'border-gray-200 hover:border-gray-300'
                            }`}
                        >
                          <img
                            src={fabric.image_url}
                            alt={fabric.name}
                            className="w-full h-16 object-contain rounded bg-gray-50"
                          />
                          <p className="text-xs mt-1 truncate">{fabric.name}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Style Selection */}
                  <div>
                    <label className="label">Select Style</label>
                    <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto scrollbar-thin">
                      {styles.map((style) => (
                        <button
                          key={style.style_id}
                          onClick={() => {
                            setSelectedStyle(style);
                            setStep(3);
                          }}
                          className={`p-2 border-2 rounded-lg transition-colors ${selectedStyle?.style_id === style.style_id
                              ? 'border-primary-600'
                              : 'border-gray-200 hover:border-gray-300'
                            }`}
                        >
                          <img
                            src={style.image_url}
                            alt={style.name}
                            className="w-full h-16 object-contain rounded bg-gray-50"
                          />
                          <p className="text-xs mt-1 truncate">{style.name}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Generate */}
          {step >= 3 && (
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-3">
                Step 3: Generate
              </h3>

              <div className="space-y-3">
                <div className="bg-gray-50 rounded-lg p-3 text-xs space-y-1">
                  <p className="font-medium text-gray-700">Selected:</p>
                  {(isBasicPlan || generationMode === 'product') && (
                    <p className="text-gray-600">Product: {selectedProduct?.name}</p>
                  )}
                  {!isBasicPlan && generationMode === 'custom' && (
                    <>
                      <p className="text-gray-600">Fabric: {selectedFabric?.name}</p>
                      <p className="text-gray-600">Style: {selectedStyle?.name}</p>
                    </>
                  )}
                  <p className="text-gray-600">Credits: 1 will be used</p>
                </div>

                <button
                  onClick={handleGenerate}
                  disabled={generating}
                  className="w-full btn btn-primary"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating... (30-60s)
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      Generate AI Visualization
                    </>
                  )}
                </button>

                <button
                  onClick={handleReset}
                  disabled={generating}
                  className="w-full btn btn-outline"
                >
                  Reset
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Preview */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-3">Preview</h3>

          <div className="border-2 border-dashed border-gray-200 rounded-lg p-8 flex items-center justify-center min-h-96">
            {generating ? (
              <div className="text-center">
                <Loader2 className="w-16 h-16 text-primary-600 animate-spin mx-auto mb-4" />
                <p className="text-sm font-medium text-gray-900 mb-1">
                  Generating your visualization...
                </p>
                <p className="text-xs text-gray-500">
                  This usually takes 30-60 seconds
                </p>
              </div>
            ) : result ? (
              <div className="w-full">
                <img
                  src={result.output_image_url}
                  alt="Generated result"
                  className="w-full rounded-lg mb-4"
                />
                <div className="flex gap-2">
                  <button onClick={handleDownload} className="flex-1 btn btn-primary">
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                  <button onClick={handleCapture} className="flex-1 btn btn-outline">
                    <ImageIcon className="w-4 h-4" />
                    View Full
                  </button>
                  <button onClick={handleReset} className="flex-1 btn btn-outline">
                    Generate New
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center">
                <ImageIcon className="w-16 h-16 text-gray-300 mx-auto mb-3" />
                <p className="text-sm text-gray-500">
                  Result will appear here after generation
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneratePage;
