import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import api from '../../lib/api';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Item {
  id: string;
  code: string;
  name: string;
  unit: string;
}

interface PRItem {
  itemId: string;
  quantity: number;
  unitPrice?: number;
  totalPrice: number;
  description?: string;
}

const PRCreate = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      purpose: '',
      requiredDate: '',
      items: [{ itemId: '', quantity: 1, unitPrice: 0, totalPrice: 0, description: '' }] as PRItem[],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const response = await api.get('/items?isActive=true');
      setItems(response.data);
    } catch (error) {
      console.error('Error fetching items:', error);
    }
  };

  const watchedItems = watch('items');

  const calculateTotal = (index: number) => {
    const item = watchedItems[index];
    if (item.quantity && item.unitPrice) {
      return item.quantity * item.unitPrice;
    }
    return 0;
  };

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      const payload = {
        purpose: data.purpose,
        requiredDate: data.requiredDate || null,
        items: data.items.map((item: PRItem) => ({
          itemId: item.itemId,
          quantity: parseFloat(item.quantity.toString()),
          unitPrice: item.unitPrice ? parseFloat(item.unitPrice.toString()) : null,
          totalPrice: calculateTotal(data.items.indexOf(item)),
          description: item.description || null,
        })),
      };

      const response = await api.post('/prs', payload);
      navigate(`/prs/${response.data.id}`);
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
        <Link to="/prs" className="text-gray-600 hover:text-gray-900">
          <ArrowLeft size={24} />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">สร้างใบขอซื้อใหม่</h1>
          <p className="text-gray-600 mt-1">กรอกข้อมูลใบขอซื้อ</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">ข้อมูลทั่วไป</h2>
          <div className="space-y-4">
            <div>
              <label className="label">วัตถุประสงค์การขอซื้อ</label>
              <textarea
                {...register('purpose', { required: 'กรุณากรอกวัตถุประสงค์' })}
                className="input"
                rows={3}
                placeholder="ระบุวัตถุประสงค์ในการขอซื้อ..."
              />
              {errors.purpose && (
                <p className="text-red-600 text-sm mt-1">{errors.purpose.message as string}</p>
              )}
            </div>

            <div>
              <label className="label">วันที่ต้องการสินค้า</label>
              <input
                type="date"
                {...register('requiredDate')}
                className="input"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">รายการสินค้า</h2>
            <button
              type="button"
              onClick={() => append({ itemId: '', quantity: 1, unitPrice: 0, totalPrice: 0, description: '' })}
              className="btn btn-secondary inline-flex items-center"
            >
              <Plus size={20} className="mr-2" />
              เพิ่มรายการ
            </button>
          </div>

          <div className="space-y-4">
            {fields.map((field, index) => (
              <div key={field.id} className="border border-gray-200 rounded-lg p-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-4">
                    <label className="label">สินค้า</label>
                    <select
                      {...register(`items.${index}.itemId`, { required: 'กรุณาเลือกสินค้า' })}
                      className="input"
                    >
                      <option value="">เลือกสินค้า...</option>
                      {items.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.code} - {item.name}
                        </option>
                      ))}
                    </select>
                    {errors.items?.[index]?.itemId && (
                      <p className="text-red-600 text-sm mt-1">กรุณาเลือกสินค้า</p>
                    )}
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
                    />
                    <p className="text-xs text-gray-500 mt-1">{getItemUnit(watchedItems[index]?.itemId)}</p>
                  </div>

                  <div className="md:col-span-2">
                    <label className="label">ราคาต่อหน่วย (บาท)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      {...register(`items.${index}.unitPrice`)}
                      className="input"
                      placeholder="0.00"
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
                    {fields.length > 1 && (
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
            ))}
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
          <Link to="/prs" className="btn btn-secondary">
            ยกเลิก
          </Link>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'กำลังบันทึก...' : 'บันทึกใบขอซื้อ'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PRCreate;

