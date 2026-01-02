import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../lib/api';
import { ArrowLeft, Send, Check, X } from 'lucide-react';
import { format } from 'date-fns';
import { useAuthStore } from '../../store/authStore';

const PODetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [po, setPO] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (id) {
      fetchPO();
    }
  }, [id]);

  const fetchPO = async () => {
    try {
      const response = await api.get(`/pos/${id}`);
      setPO(response.data);
    } catch (error) {
      console.error('Error fetching PO:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!window.confirm('ยืนยันส่งใบสั่งซื้อให้ผู้จำหน่าย?')) return;

    setActionLoading(true);
    try {
      await api.post(`/pos/${id}/send`);
      fetchPO();
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAccept = async (action: 'accept' | 'reject') => {
    const message = action === 'accept' ? 'ยืนยันว่าผู้จำหน่ายรับใบสั่งซื้อนี้?' : 'ยืนยันว่าผู้จำหน่ายปฏิเสธใบสั่งซื้อนี้?';
    if (!window.confirm(message)) return;

    setActionLoading(true);
    try {
      await api.post(`/pos/${id}/accept`, { action });
      fetchPO();
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      DRAFT: 'bg-gray-100 text-gray-800',
      SENT: 'bg-blue-100 text-blue-800',
      ACCEPTED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      CANCELLED: 'bg-gray-100 text-gray-800',
      COMPLETED: 'bg-purple-100 text-purple-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusText = (status: string) => {
    const texts: Record<string, string> = {
      DRAFT: 'ร่าง',
      SENT: 'ส่งแล้ว',
      ACCEPTED: 'รับแล้ว',
      REJECTED: 'ปฏิเสธ',
      CANCELLED: 'ยกเลิก',
      COMPLETED: 'เสร็จสมบูรณ์',
    };
    return texts[status] || status;
  };

  const canSend = (user?.role === 'PROCUREMENT' || user?.role === 'ADMIN') && po?.status === 'DRAFT';
  const canAccept = (user?.role === 'PROCUREMENT' || user?.role === 'ADMIN') && po?.status === 'SENT';

  if (loading) {
    return <div className="text-center py-12">กำลังโหลด...</div>;
  }

  if (!po) {
    return <div className="text-center py-12">ไม่พบข้อมูล</div>;
  }

  const totalAmount = po.items.reduce((sum: number, item: any) => sum + item.totalPrice, 0);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4">
        <Link to="/pos" className="text-gray-600 hover:text-gray-900">
          <ArrowLeft size={24} />
        </Link>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{po.poNumber}</h1>
              <p className="text-gray-600 mt-1">รายละเอียดใบสั่งซื้อ</p>
            </div>
            <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(po.status)}`}>
              {getStatusText(po.status)}
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      {(canSend || canAccept) && (
        <div className="card bg-primary-50 border border-primary-200">
          <div className="flex flex-wrap gap-3">
            {canSend && (
              <button
                onClick={handleSend}
                disabled={actionLoading}
                className="btn btn-primary inline-flex items-center"
              >
                <Send size={20} className="mr-2" />
                ส่งให้ผู้จำหน่าย
              </button>
            )}
            {canAccept && (
              <>
                <button
                  onClick={() => handleAccept('accept')}
                  disabled={actionLoading}
                  className="btn bg-green-600 text-white hover:bg-green-700 inline-flex items-center"
                >
                  <Check size={20} className="mr-2" />
                  รับใบสั่งซื้อ
                </button>
                <button
                  onClick={() => handleAccept('reject')}
                  disabled={actionLoading}
                  className="btn btn-danger inline-flex items-center"
                >
                  <X size={20} className="mr-2" />
                  ปฏิเสธ
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* PO Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">ข้อมูลทั่วไป</h2>
          <dl className="space-y-3">
            <div>
              <dt className="text-sm font-medium text-gray-500">ผู้จำหน่าย</dt>
              <dd className="text-gray-900">{po.supplier.name}</dd>
              {po.supplier.contactPerson && (
                <dd className="text-sm text-gray-600">ผู้ติดต่อ: {po.supplier.contactPerson}</dd>
              )}
            </div>
            {po.pr && (
              <div>
                <dt className="text-sm font-medium text-gray-500">PR ที่เกี่ยวข้อง</dt>
                <dd>
                  <Link to={`/prs/${po.pr.id}`} className="text-primary-600 hover:text-primary-700">
                    {po.pr.prNumber}
                  </Link>
                </dd>
              </div>
            )}
            <div>
              <dt className="text-sm font-medium text-gray-500">สร้างโดย</dt>
              <dd className="text-gray-900">{po.createdBy.name}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">วันที่สร้าง</dt>
              <dd className="text-gray-900">{format(new Date(po.createdAt), 'dd/MM/yyyy HH:mm')}</dd>
            </div>
            {po.expectedDate && (
              <div>
                <dt className="text-sm font-medium text-gray-500">วันที่คาดว่าจะได้รับ</dt>
                <dd className="text-gray-900">{format(new Date(po.expectedDate), 'dd/MM/yyyy')}</dd>
              </div>
            )}
            {po.deliveryAddress && (
              <div>
                <dt className="text-sm font-medium text-gray-500">ที่อยู่จัดส่ง</dt>
                <dd className="text-gray-900">{po.deliveryAddress}</dd>
              </div>
            )}
            {po.terms && (
              <div>
                <dt className="text-sm font-medium text-gray-500">เงื่อนไขการชำระเงิน</dt>
                <dd className="text-gray-900">{po.terms}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">หมายเหตุ</h2>
          <p className="text-gray-900 whitespace-pre-wrap">{po.notes || '-'}</p>
        </div>
      </div>

      {/* Items */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">รายการสินค้า</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">รหัส</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ชื่อสินค้า</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">จำนวน</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">ราคาต่อหน่วย</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">รวม</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {po.items.map((item: any, index: number) => (
                <tr key={index}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.item.code}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {item.item.name}
                    {item.description && (
                      <p className="text-xs text-gray-500 mt-1">{item.description}</p>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                    {item.quantity} {item.item.unit}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                    {item.unitPrice.toFixed(2)} บาท
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
                    {item.totalPrice.toFixed(2)} บาท
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-50">
              <tr>
                <td colSpan={4} className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                  รวมทั้งสิ้น
                </td>
                <td className="px-6 py-4 text-right text-lg font-bold text-gray-900">
                  {totalAmount.toFixed(2)} บาท
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PODetail;

