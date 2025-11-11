import { useEffect, useState } from 'react';
import { Image as ImageIcon, Trash2 } from 'lucide-react';
import { generationService } from '../../api/services';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import toast from 'react-hot-toast';

const GenerationsPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  useEffect(() => {
    fetchGenerations();
  }, [page]);

  const fetchGenerations = async () => {
    setLoading(true);
    try {
      const { data } = await generationService.getAll({ page, limit });
      const payload = data?.data || {};
      setItems(payload.generations || payload.items || []);
      setTotal(payload.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to load generations:', error);
      toast.error(error.message || 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await generationService.delete(id);
      toast.success('Deleted');
      // Refresh current page; if last item on last page removed, step back a page
      if (items.length === 1 && page > 1) setPage(page - 1); else fetchGenerations();
    } catch (error) {
      toast.error(error.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Generation History</h1>
        <p className="text-sm text-gray-600 mt-1">Your recent AI visualizations</p>
      </div>

      <div className="card">
        {loading ? (
          <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
        ) : (items.length === 0 ? (
          <EmptyState
            icon={ImageIcon}
            title="No generations yet"
            description="Run a generation to see it here"
          />
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {items.map((g) => (
                <div key={g.generation_id} className="border border-gray-200 rounded-lg p-2">
                  <div className="w-full h-48 bg-gray-50 rounded flex items-center justify-center">
                    <img
                      src={g.output_thumbnail_url || g.output_image_url}
                      alt="Generation"
                      className="max-h-48 object-contain rounded"
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="text-xs text-gray-600 truncate">{g.customer_name || 'Customer'}</p>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => window.open(g.output_image_url, '_blank')}
                        className="px-2 py-1 text-xs btn btn-outline"
                      >
                        View
                      </button>
                      <button
                        onClick={async () => {
                          try {
                            const res = await fetch(g.output_image_url);
                            const blob = await res.blob();
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'vton-image.png';
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            URL.revokeObjectURL(url);
                          } catch {}
                        }}
                        className="px-2 py-1 text-xs btn btn-primary"
                      >
                        Download
                      </button>
                      <button
                        onClick={() => handleDelete(g.generation_id)}
                        className="px-2 py-1 text-xs btn btn-outline text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              hasNextPage={page < totalPages}
              hasPrevPage={page > 1}
            />
          </>
        ))}
      </div>
    </div>
  );
};

export default GenerationsPage;


