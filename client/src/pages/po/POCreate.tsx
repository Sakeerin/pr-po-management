import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import api from '../../lib/api';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';

interface Supplier {
  id: string;
  code: string;
  name: string;
}

interface Item {
  id: string;
  code: string;
  name: string;
  unit: string;
}

interface PR {
  id: string;
  prNumber: string;
  items: Array<{ item: Item; quantity: number; unitPrice?: number }>;
}

interface POItem {
  itemId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  description?: string;
}

const POCreate = () => {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [prs, setPRs] = useState<PR[]>([]);
  const [selectedPR, setSelectedPR] = useState<PR | null>(null);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      prId: '',
      supplierId: '',
      expectedDate: '',
      deliveryAddress: '',
      terms: '',
      notes: '',
      items: [] as POItem[],
    },
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'items',
  });

  const watchedItems = watch('items');
  const watchedPRId = watch('prId');

  useEffect(() => {
    fetchSuppliers();
    fetchItems();
    fetchPRs();
  }, []);

  useEffect(() => {
    if (watchedPRId) {
      const pr = prs.find((p) => p.id === watchedPRId);
      if (pr) {
        setSelectedPR(pr);
        const poItems: POItem[] = pr.items.map((item: any) => ({
          itemId: item.item.id,
          quantity: item.quantity,
          unitPrice: item.unitPrice || 0,
          totalPrice: item.quantity * (item.unitPrice || 0),
          description: item.description || '',
        }));
        replace(poItems);
      }
    } else {
      setSelectedPR(null);
      if (fields.length === 0) {
        append({ itemId: '', quantity: 1, unitPrice: 0, totalPrice: 0, description: '' });
      }
    }
  }, [watchedPRId, prs]);

  const fetchSuppliers = async () => {
    try {
      const response = await api.get('/suppliers?isActive=true');
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
    }
  };

  const fetchItems = async () => {
    try {
      const response = await api.get('/items?isActive=true');
      setItems(response.data);
    } catch (error) {
      console.error('Error fetching items:', error);
    }
  };

  const fetchPRs = async () => {
    try {
      const response = await api.get('/prs?status=APPROVED');
      setPRs(response.data);
    } catch (error) {
      console.error('Error fetching PRs:', error);
    }
  };

  const calculateTotal = (index: number) => {
    const item = watchedItems[index];
    if (item?.quantity && item?.unitPrice) {
      return item.quantity * item.unitPrice;
    }
    return 0;
  };

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      const payload = {
        prId: data.prId || null,
        supplierId: data.supplierId,
        expectedDate: data.expectedDate || null,
        deliveryAddress: data.deliveryAddress || null,
        terms: data.terms || null,
        notes: data.notes || null,
        items: data.items.map((item: POItem, index: number) => ({
          itemId: item.itemId,
          quantity: parseFloat(item.quantity.toString()),
          unitPrice: parseFloat(item.unitPrice.toString()),
          totalPrice: calculateTotal(index),
          description: item.description || null,
        })),
      };

      const response = await api.post('/pos', payload);
      navigate(`/pos/${response.data.id}`);
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    } finally {
      setLoading(false);
    }
  };

  const getItemUnit = (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    return item?.unit || '';
  };

  const grandTotal = watchedItems.reduce((sum, item, index) => sum + calculateTotal(index), 0);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4">
        <Link to="/pos" className="text-gray-600 hover:text-gray-900">
          <ArrowLeft size={24} />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">สร้างใบสั่งซื้อใหม่</h1>
          <p className="text-gray-600 mt-1">กรอกข้อมูลใบสั่งซื้อ</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">ข้อมูลทั่วไป</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">ใบขอซื้อที่เกี่ยวข้อง (ไม่บังคับ)</label>
              <select {...register('prId')} className="input">
                <option value="">เลือก PR...</option>
                {prs.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.prNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">ผู้จำหน่าย *</label>
              <select
                {...register('supplierId', { required: 'กรุณาเลือกผู้จำหน่าย' })}
                className="input"
              >
                <option value="">เลือกผู้จำหน่าย...</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.code} - {supplier.name}
                  </option>
                ))}
              </select>
              {errors.supplierId && (
                <p className="text-red-600 text-sm mt-1">{errors.supplierId.message as string}</p>
              )}
            </div>

            <div>
              <label className="label">วันที่คาดว่าจะได้รับสินค้า</label>
              <input type="date" {...register('expectedDate')} className="input" />
            </div>

            <div>
              <label className="label">ที่อยู่จัดส่ง</label>
              <input
                type="text"
                {...register('deliveryAddress')}
                className="input"
                placeholder="ระบุที่อยู่จัดส่ง..."
              />
            </div>

            <div>
              <label className="label">เงื่อนไขการชำระเงิน</label>
              <input
                type="text"
                {...register('terms')}
                className="input"
                placeholder="เช่น เงินสด, เช็ค, โอนเงิน..."
              />
            </div>

            <div>
              <label className="label">หมายเหตุ</label>
              <input type="text" {...register('notes')} className="input" placeholder="หมายเหตุเพิ่มเติม..." />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">รายการสินค้า</h2>
            {!selectedPR && (
              <button
                type="button"
                onClick={() => append({ itemId: '', quantity: 1, unitPrice: 0, totalPrice: 0, description: '' })}
                className="btn btn-secondary inline-flex items-center"
              >
                <Plus size={20} className="mr-2" />
                เพิ่มรายการ
              </button>
            )}
          </div>

          <div className="space-y-4">
            {fields.length === 0 ? (
              <p className="text-gray-500 text-center py-4">กรุณาเลือก PR เพื่อโหลดรายการสินค้า</p>
            ) : (
              fields.map((field, index) => (
                <div key={field.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-4">
                      <label className="label">สินค้า</label>
                      <select
                        {...register(`items.${index}.itemId`, { required: 'กรุณาเลือกสินค้า' })}
                        className="input"
                        disabled={!!selectedPR}
                      >
                        <option value="">เลือกสินค้า...</option>
                        {items.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.code} - {item.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className="label">จำนวน</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        {...register(`items.${index}.quantity`, {
                          required: 'กรุณากรอกจำนวน',
                          min: { value: 0.01, message: 'จำนวนต้องมากกว่า 0' },
                        })}
                        className="input"
                        disabled={!!selectedPR}
                      />
                      <p className="text-xs text-gray-500 mt-1">{getItemUnit(watchedItems[index]?.itemId)}</p>
                    </div>

                    <div className="md:col-span-2">
                      <label className="label">ราคาต่อหน่วย (บาท) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        {...register(`items.${index}.unitPrice`, {
                          required: 'กรุณากรอกราคา',
                          min: { value: 0.01, message: 'ราคาต้องมากกว่า 0' },
                        })}
                        className="input"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="label">รวม (บาท)</label>
                      <input
                        type="number"
                        value={calculateTotal(index).toFixed(2)}
                        readOnly
                        className="input bg-gray-50"
                      />
                    </div>

                    <div className="md:col-span-1 flex items-end">
                      {!selectedPR && fields.length > 1 && (
                        <button
                          type="button"
                          onClick={() => remove(index)}
                          className="btn btn-danger p-2"
                          title="ลบรายการ"
                        >
                          <Trash2 size={20} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="label">รายละเอียด (ถ้ามี)</label>
                    <input
                      type="text"
                      {...register(`items.${index}.description`)}
                      className="input"
                      placeholder="ระบุรายละเอียดเพิ่มเติม..."
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-gray-200">
            <div className="flex justify-end">
              <div className="text-right">
                <p className="text-sm text-gray-600">รวมทั้งสิ้น</p>
                <p className="text-2xl font-bold text-gray-900">{grandTotal.toFixed(2)} บาท</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-4">
          <Link to="/pos" className="btn btn-secondary">
            ยกเลิก
          </Link>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'กำลังบันทึก...' : 'บันทึกใบสั่งซื้อ'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default POCreate;

