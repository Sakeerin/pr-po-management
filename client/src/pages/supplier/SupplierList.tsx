import { useEffect, useState } from 'react';
import api from '../../lib/api';
import { Plus, Search, Edit, Trash2 } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { format } from 'date-fns';

interface Supplier {
  id: string;
  code: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  contactPerson?: string;
  isActive: boolean;
  createdAt: string;
}

const SupplierList = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const { user } = useAuthStore();
  const canEdit = user?.role === 'PROCUREMENT' || user?.role === 'ADMIN';

  useEffect(() => {
    fetchSuppliers();
  }, [showInactive]);

  const fetchSuppliers = async () => {
    try {
      const params: any = {};
      if (!showInactive) params.isActive = 'true';
      const response = await api.get('/suppliers', { params });
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('ยืนยันลบผู้จำหน่ายนี้?')) return;

    try {
      await api.delete(`/suppliers/${id}`);
      fetchSuppliers();
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  const filteredSuppliers = suppliers.filter(
    (supplier) =>
      supplier.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      supplier.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="text-center py-12">กำลังโหลด...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">ผู้จำหน่าย</h1>
          <p className="text-gray-600 mt-1">จัดการข้อมูลผู้จำหน่าย</p>
        </div>
        {canEdit && (
          <button
            onClick={() => alert('ฟีเจอร์นี้กำลังพัฒนา')}
            className="btn btn-primary inline-flex items-center justify-center"
          >
            <Plus size={20} className="mr-2" />
            เพิ่มผู้จำหน่าย
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="ค้นหาด้วยรหัส, ชื่อ หรืออีเมล..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="w-4 h-4 text-primary-600 rounded"
            />
            <span className="text-sm text-gray-700">แสดงผู้จำหน่ายที่ปิดใช้งาน</span>
          </label>
        </div>
      </div>

      {/* Suppliers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSuppliers.length === 0 ? (
          <div className="col-span-full text-center py-12 text-gray-500">
            ไม่พบข้อมูล
          </div>
        ) : (
          filteredSuppliers.map((supplier) => (
            <div key={supplier.id} className="card">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{supplier.name}</h3>
                  <p className="text-sm text-gray-500">รหัส: {supplier.code}</p>
                </div>
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    supplier.isActive
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {supplier.isActive ? 'ใช้งาน' : 'ปิดใช้งาน'}
                </span>
              </div>

              <div className="space-y-2 text-sm">
                {supplier.contactPerson && (
                  <p className="text-gray-600">
                    <span className="font-medium">ผู้ติดต่อ:</span> {supplier.contactPerson}
                  </p>
                )}
                {supplier.email && (
                  <p className="text-gray-600">
                    <span className="font-medium">อีเมล:</span> {supplier.email}
                  </p>
                )}
                {supplier.phone && (
                  <p className="text-gray-600">
                    <span className="font-medium">โทรศัพท์:</span> {supplier.phone}
                  </p>
                )}
                {supplier.taxId && (
                  <p className="text-gray-600">
                    <span className="font-medium">เลขผู้เสียภาษี:</span> {supplier.taxId}
                  </p>
                )}
                {supplier.address && (
                  <p className="text-gray-600">
                    <span className="font-medium">ที่อยู่:</span> {supplier.address}
                  </p>
                )}
              </div>

              {canEdit && (
                <div className="mt-4 pt-4 border-t border-gray-200 flex gap-2">
                  <button
                    onClick={() => alert('ฟีเจอร์นี้กำลังพัฒนา')}
                    className="flex-1 btn btn-secondary text-sm inline-flex items-center justify-center"
                  >
                    <Edit size={16} className="mr-1" />
                    แก้ไข
                  </button>
                  {user?.role === 'ADMIN' && (
                    <button
                      onClick={() => handleDelete(supplier.id)}
                      className="btn btn-danger text-sm inline-flex items-center justify-center"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default SupplierList;

