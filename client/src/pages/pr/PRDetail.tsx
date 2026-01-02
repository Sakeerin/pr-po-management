import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../lib/api';
import { ArrowLeft, Check, X, Send } from 'lucide-react';
import { format } from 'date-fns';
import { useAuthStore } from '../../store/authStore';

const PRDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [pr, setPR] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (id) {
      fetchPR();
    }
  }, [id]);

  const fetchPR = async () => {
    try {
      const response = await api.get(`/prs/${id}`);
      setPR(response.data);
    } catch (error) {
      console.error('Error fetching PR:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!window.confirm('ยืนยันส่งใบขอซื้อเพื่ออนุมัติ?')) return;

    setActionLoading(true);
    try {
      await api.post(`/prs/${id}/submit`);
      fetchPR();
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprove = async (action: 'approve' | 'reject') => {
    const message = action === 'approve' ? 'ยืนยันอนุมัติใบขอซื้อนี้?' : 'ยืนยันปฏิเสธใบขอซื้อนี้?';
    if (!window.confirm(message)) return;

    const rejectionReason = action === 'reject' ? prompt('ระบุเหตุผลในการปฏิเสธ:') : null;
    if (action === 'reject' && !rejectionReason) return;

    setActionLoading(true);
    try {
      await api.post(`/prs/${id}/approve`, { action, rejectionReason });
      fetchPR();
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      DRAFT: 'bg-gray-100 text-gray-800',
      PENDING_APPROVAL: 'bg-yellow-100 text-yellow-800',
      APPROVED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      CANCELLED: 'bg-gray-100 text-gray-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusText = (status: string) => {
    const texts: Record<string, string> = {
      DRAFT: 'ร่าง',
      PENDING_APPROVAL: 'รออนุมัติ',
      APPROVED: 'อนุมัติแล้ว',
      REJECTED: 'ปฏิเสธ',
      CANCELLED: 'ยกเลิก',
    };
    return texts[status] || status;
  };

  const canEdit = pr?.status === 'DRAFT' && (pr?.createdById === user?.id || user?.role === 'ADMIN');
  const canSubmit = pr?.status === 'DRAFT' && (pr?.createdById === user?.id || user?.role === 'ADMIN');
  const canApprove = (user?.role === 'MANAGER' || user?.role === 'ADMIN') && pr?.status === 'PENDING_APPROVAL';

  if (loading) {
    return <div className="text-center py-12">กำลังโหลด...</div>;
  }

  if (!pr) {
    return <div className="text-center py-12">ไม่พบข้อมูล</div>;
  }

  const totalAmount = pr.items.reduce((sum: number, item: any) => sum + item.totalPrice, 0);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4">
        <Link to="/prs" className="text-gray-600 hover:text-gray-900">
          <ArrowLeft size={24} />
        </Link>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{pr.prNumber}</h1>
              <p className="text-gray-600 mt-1">รายละเอียดใบขอซื้อ</p>
            </div>
            <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(pr.status)}`}>
              {getStatusText(pr.status)}
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      {(canSubmit || canApprove) && (
        <div className="card bg-primary-50 border border-primary-200">
          <div className="flex flex-wrap gap-3">
            {canSubmit && (
              <button
                onClick={handleSubmit}
                disabled={actionLoading}
                className="btn btn-primary inline-flex items-center"
              >
                <Send size={20} className="mr-2" />
                ส่งเพื่ออนุมัติ
              </button>
            )}
            {canApprove && (
              <>
                <button
                  onClick={() => handleApprove('approve')}
                  disabled={actionLoading}
                  className="btn bg-green-600 text-white hover:bg-green-700 inline-flex items-center"
                >
                  <Check size={20} className="mr-2" />
                  อนุมัติ
                </button>
                <button
                  onClick={() => handleApprove('reject')}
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

      {/* PR Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">ข้อมูลทั่วไป</h2>
          <dl className="space-y-3">
            <div>
              <dt className="text-sm font-medium text-gray-500">สร้างโดย</dt>
              <dd className="text-gray-900">{pr.createdBy.name}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">วันที่สร้าง</dt>
              <dd className="text-gray-900">{format(new Date(pr.createdAt), 'dd/MM/yyyy HH:mm')}</dd>
            </div>
            {pr.requiredDate && (
              <div>
                <dt className="text-sm font-medium text-gray-500">วันที่ต้องการสินค้า</dt>
                <dd className="text-gray-900">{format(new Date(pr.requiredDate), 'dd/MM/yyyy')}</dd>
              </div>
            )}
            {pr.approvedBy && (
              <div>
                <dt className="text-sm font-medium text-gray-500">อนุมัติโดย</dt>
                <dd className="text-gray-900">{pr.approvedBy.name}</dd>
              </div>
            )}
            {pr.approvalDate && (
              <div>
                <dt className="text-sm font-medium text-gray-500">วันที่อนุมัติ</dt>
                <dd className="text-gray-900">{format(new Date(pr.approvalDate), 'dd/MM/yyyy HH:mm')}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">วัตถุประสงค์</h2>
          <p className="text-gray-900 whitespace-pre-wrap">{pr.purpose || '-'}</p>
          {pr.rejectionReason && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <h3 className="text-sm font-medium text-red-600 mb-2">เหตุผลในการปฏิเสธ</h3>
              <p className="text-gray-900">{pr.rejectionReason}</p>
            </div>
          )}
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
              {pr.items.map((item: any, index: number) => (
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
                    {item.unitPrice ? item.unitPrice.toFixed(2) : '-'} บาท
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

      {/* Related POs */}
      {pr.purchaseOrders && pr.purchaseOrders.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">ใบสั่งซื้อที่เกี่ยวข้อง</h2>
          <div className="space-y-2">
            {pr.purchaseOrders.map((po: any) => (
              <Link
                key={po.id}
                to={`/pos/${po.id}`}
                className="block p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-primary-600">{po.poNumber}</span>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(po.status)}`}>
                    {getStatusText(po.status)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PRDetail;

