import { useEffect, useState } from 'react';
import api from '../lib/api';
import { FileText, ShoppingCart, Users, Package, TrendingUp, Clock, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';

interface DashboardStats {
  stats: {
    totalPRs: number;
    pendingPRs: number;
    approvedPRs: number;
    totalPOs: number;
    pendingPOs: number;
    acceptedPOs: number;
    totalSuppliers: number;
    totalItems: number;
  };
  recentPRs: any[];
  recentPOs: any[];
}

const Dashboard = () => {
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await api.get('/dashboard/stats');
      setData(response.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      DRAFT: 'bg-gray-100 text-gray-800',
      PENDING_APPROVAL: 'bg-yellow-100 text-yellow-800',
      APPROVED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      SENT: 'bg-blue-100 text-blue-800',
      ACCEPTED: 'bg-green-100 text-green-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return <div className="text-center py-12">กำลังโหลด...</div>;
  }

  if (!data) {
    return <div className="text-center py-12">ไม่พบข้อมูล</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">แดชบอร์ด</h1>
        <p className="text-gray-600 mt-1">ภาพรวมระบบจัดการ PR & PO</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="ใบขอซื้อทั้งหมด"
          value={data.stats.totalPRs}
          icon={FileText}
          color="blue"
          subtitle={`รออนุมัติ: ${data.stats.pendingPRs} | อนุมัติแล้ว: ${data.stats.approvedPRs}`}
        />
        <StatCard
          title="ใบสั่งซื้อทั้งหมด"
          value={data.stats.totalPOs}
          icon={ShoppingCart}
          color="green"
          subtitle={`รอตอบรับ: ${data.stats.pendingPOs} | รับแล้ว: ${data.stats.acceptedPOs}`}
        />
        <StatCard
          title="ผู้จำหน่าย"
          value={data.stats.totalSuppliers}
          icon={Users}
          color="purple"
        />
        <StatCard
          title="รายการสินค้า"
          value={data.stats.totalItems}
          icon={Package}
          color="orange"
        />
      </div>

      {/* Recent PRs and POs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent PRs */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">ใบขอซื้อล่าสุด</h2>
            <Link to="/prs" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              ดูทั้งหมด →
            </Link>
          </div>
          <div className="space-y-3">
            {data.recentPRs.length === 0 ? (
              <p className="text-gray-500 text-center py-4">ไม่มีข้อมูล</p>
            ) : (
              data.recentPRs.map((pr) => (
                <Link
                  key={pr.id}
                  to={`/prs/${pr.id}`}
                  className="block p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{pr.prNumber}</p>
                      <p className="text-sm text-gray-600">{pr.createdBy.name}</p>
                      <p className="text-xs text-gray-500">
                        {format(new Date(pr.createdAt), 'dd/MM/yyyy HH:mm')}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(pr.status)}`}>
                      {pr.status}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent POs */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">ใบสั่งซื้อล่าสุด</h2>
            <Link to="/pos" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              ดูทั้งหมด →
            </Link>
          </div>
          <div className="space-y-3">
            {data.recentPOs.length === 0 ? (
              <p className="text-gray-500 text-center py-4">ไม่มีข้อมูล</p>
            ) : (
              data.recentPOs.map((po) => (
                <Link
                  key={po.id}
                  to={`/pos/${po.id}`}
                  className="block p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{po.poNumber}</p>
                      <p className="text-sm text-gray-600">{po.supplier.name}</p>
                      <p className="text-xs text-gray-500">
                        {format(new Date(po.createdAt), 'dd/MM/yyyy HH:mm')}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(po.status)}`}>
                      {po.status}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  color: string;
  subtitle?: string;
}

const StatCard = ({ title, value, icon: Icon, color, subtitle }: StatCardProps) => {
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600',
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon size={24} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

