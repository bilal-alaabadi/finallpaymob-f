// ========================= PaymentSuccess.jsx (باستخدام state من React Router) =========================
import React, { useEffect, useState } from 'react';
import { getBaseUrl } from '../utils/baseURL';
import { useDispatch, useSelector } from 'react-redux';
import { clearCart } from '../redux/features/cart/cartSlice';
import { useLocation, useNavigate } from 'react-router-dom';

const PaymentSuccess = () => {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const dispatch = useDispatch();
  const { selectedItems } = useSelector((state) => state.cart);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // ✅ احصل على البيانات من state React Router
    const routerState = location.state;
    const query = new URLSearchParams(window.location.search);
    const client_reference_id = query.get('client_reference_id');
    const success = query.get('success');
    const pending = query.get('pending');

    // ✅ تحقق من معلمات URL
    if (!client_reference_id) {
      setError("معرّف الطلب مفقود في الرابط");
      return;
    }

    if (success !== 'true' || pending !== 'false') {
      setError("لم تكتمل عملية الدفع بنجاح");
      return;
    }

    // ✅ تحقق من وجود البيانات في state
    if (!routerState || !routerState.order) {
      setError("بيانات الطلب غير متوفرة. يرجى تحديث الصفحة أو الاتصال بالدعم.");
      return;
    }

    // ✅ نظف السلة إذا كانت العملية ناجحة
    if (selectedItems ) {
      console.log('clearing')
      dispatch(clearCart());
    }

    // ✅ استخدم البيانات مباشرة من state
    const orderData = {
      ...routerState.order,
      orderId: client_reference_id,
      paymobTransactionId: query.get('id'),
      status: "completed",
      createdAt: new Date().toISOString(),
      paidAt: new Date().toISOString()
    };

    setOrder(orderData);

    // ✅ احصل على تفاصيل المنتجات
    const fetchProductsDetails = async () => {
      setProductsLoading(true);
      try {
        const productsDetails = await Promise.all(
          (routerState.order.products || []).map(async (item) => {
            let fetched = {};
            try {
              const response = await fetch(`${getBaseUrl()}/api/products/${item.productId}`);
              if (response.ok) {
                const productData = await response.json();
                fetched = productData?.product || {};
              }
            } catch (err) {
              console.warn(`Failed to fetch product ${item.productId}:`, err);
            }

            // ✅ بطاقة هدية لكل منتج
            const gc = item.giftCard && (item.giftCard.from || item.giftCard.to || item.giftCard.phone || item.giftCard.note)
              ? item.giftCard
              : (routerState.order.giftCard && (routerState.order.giftCard.from || routerState.order.giftCard.to || routerState.order.giftCard.phone || routerState.order.giftCard.note)
                  ? routerState.order.giftCard
                  : null);

            return {
              productId: item.productId,
              name: item.name || fetched.name || 'منتج',
              quantity: item.quantity,
              measurements: item.measurements || {},
              selectedSize: item.selectedSize,
              category: item.category || fetched.category || '',
              image: item.image || fetched.image || '',
              description: fetched.description || '',
              price: item.price ?? fetched.regularPrice ?? fetched.price ?? 0,
              giftCard: gc,
            };
          })
        );

        setProducts(productsDetails);
      } catch (error) {
        console.error('Error fetching products:', error);
      } finally {
        setProductsLoading(false);
      }
    };

    fetchProductsDetails();

  }, [dispatch, selectedItems, location.state]);

  const currency = order?.country === 'الإمارات' ? 'د.إ' : 'ر.ع.';
  const exchangeRate = order?.country === 'الإمارات' ? 9.5 : 1;

  const formatPrice = (price) => (Number(price || 0) * exchangeRate).toFixed(2);

  const renderMeasurements = (m) => {
    if (!m || typeof m !== 'object') return null;
    const entries = Object.entries(m).filter(([_, v]) => v !== '' && v !== null && v !== undefined);
    if (entries.length === 0) return null;
    return (
      <div className="mt-3 text-sm rounded p-3">
        <h5 className="font-semibold mb-2">القياسات / الخيارات:</h5>
        <ul className="list-disc pr-5 space-y-1">
          {entries.map(([key, val]) => (
            <li key={key}>
              <span className="font-medium">{key}:</span> <span>{String(val)}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  if (error) return (
    <div className="section__container text-red-500 text-center py-8">
      <h2 className="text-2xl font-bold mb-4">خطأ في تأكيد الدفع</h2>
      <p>{error}</p>
      <div className="flex gap-4 justify-center mt-4">
        <button 
          onClick={() => window.location.reload()}
          className="bg-gray-600 text-white px-6 py-2 rounded-md hover:bg-gray-700 transition-colors"
        >
          إعادة تحميل
        </button>
        <button 
          onClick={() => navigate('/')}
          className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
        >
          العودة للرئيسية
        </button>
      </div>
    </div>
  );
  
  if (!order) return (
    <div className="section__container text-center py-8">
      <div className="bg-blue-100 rounded-full p-6 mb-4 inline-block">
        <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
      <h2 className="text-2xl font-bold text-blue-700 mb-2">جاري تحميل تفاصيل الطلب</h2>
      <p className="text-gray-600">نحن نحضر تفاصيل طلبك...</p>
    </div>
  );

  const isDeposit = !!order.depositMode;
  const remaining = Number(order.remainingAmount || 0);
  const hasGift = Boolean(
    order?.giftCard &&
    (order.giftCard.from || order.giftCard.to || order.giftCard.phone || order.giftCard.note)
  );

  return (
    <section className='section__container rounded p-6' dir="rtl">
      <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-center mb-4">
          <div className="bg-green-100 rounded-full p-3">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>
        <h2 className="text-2xl font-bold text-center text-green-700 mb-2">
          تم الدفع بنجاح
          {hasGift && (
            <span className="mr-2 inline-block text-sm font-semibold px-2 py-0.5 rounded bg-pink-100 text-pink-800 align-middle">
              هدية 🎁
            </span>
          )}
        </h2>
        <p className="text-gray-600 text-center">رقم الطلب: {order.orderId}</p>
        {order.paymobTransactionId && (
          <p className="text-gray-600 text-center">معرّف المعاملة: {order.paymobTransactionId}</p>
        )}
        <p className="text-green-600 text-center mt-2 font-semibold">
          {location.state?.message || 'شكراً لثقتك بنا! تم تأكيد طلبك بنجاح.'}
        </p>
      </div>

      {/* عرض بطاقة الهدية إن وُجدت */}
      {hasGift && (
        <div className="mt-4 p-4 rounded-md bg-pink-50 border border-pink-200 text-pink-900">
          <h4 className="font-semibold mb-3 text-lg">🎁 بيانات بطاقة الهدية</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {order.giftCard.from && <div><span className="font-medium">من: </span>{order.giftCard.from}</div>}
            {order.giftCard.to && <div><span className="font-medium">إلى: </span>{order.giftCard.to}</div>}
            {order.giftCard.phone && <div><span className="font-medium">رقم المستلم: </span>{order.giftCard.phone}</div>}
            {order.giftCard.note && <div className="md:col-span-2"><span className="font-medium">ملاحظات الهدية: </span>{order.giftCard.note}</div>}
          </div>
        </div>
      )}

      {isDeposit && (
        <div className="mt-4 p-4 rounded-md bg-amber-50 border border-amber-200 text-amber-800">
          <h4 className="font-semibold mb-2">💳 دفع مقدم</h4>
          <p>تم دفع مبلغ <span className="font-semibold">{formatPrice(order.amount)} {currency}</span> كمقدم.</p>
          <p className="mt-1">المبلغ المتبقي: <span className="font-semibold">{formatPrice(remaining)} {currency}</span></p>
        </div>
      )}

      {/* تفاصيل المنتجات */}
      <div className="mt-8 pt-6">
        <h3 className="text-xl font-bold mb-4">🛍️ تفاصيل المنتجات</h3>
        {productsLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">جاري تحميل تفاصيل المنتجات...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {products.length > 0 ? (
              products.map((product, index) => (
                <div key={index} className="flex flex-col md:flex-row gap-4 p-4 border rounded-lg bg-white">
                  <div className="md:w-1/4">
                    <img
                      src={Array.isArray(product.image) ? product.image[0] : product.image}
                      alt={product.name}
                      className="w-full h-48 object-cover rounded-md"
                      onError={(e) => {
                        e.target.src = "https://via.placeholder.com/150";
                        e.target.alt = "صورة غير متوفرة";
                      }}
                    />
                  </div>
                  <div className="md:w-3/4">
                    <h4 className="text-lg font-semibold">{product.name}</h4>
                    {product.description && (
                      <p className="text-gray-600 mt-2">{product.description}</p>
                    )}

                    <div className="grid grid-cols-2 gap-4 mt-3">
                      <div><span className="font-medium">الفئة: </span>{product.category || '—'}</div>
                      <div><span className="font-medium">الكمية: </span>{product.quantity}</div>
                      {product.selectedSize && (
                        <div><span className="font-medium">الحجم: </span>{product.selectedSize}</div>
                      )}
                      <div><span className="font-medium">السعر: </span>{formatPrice(product.price)} {currency}</div>
                    </div>

                    {renderMeasurements(product.measurements)}

                    {/* بطاقة الهدية للمنتج */}
                    {product.giftCard && (
                      <div className="mt-3 p-3 rounded-md bg-pink-50 border border-pink-200 text-pink-900">
                        <div className="font-semibold mb-1">🎁 بطاقة هدية</div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {product.giftCard.from && <div><span className="font-medium">من: </span>{product.giftCard.from}</div>}
                          {product.giftCard.to && <div><span className="font-medium">إلى: </span>{product.giftCard.to}</div>}
                          {product.giftCard.phone && <div><span className="font-medium">رقم المستلم: </span>{product.giftCard.phone}</div>}
                          {product.giftCard.note && <div className="md:col-span-2"><span className="font-medium">ملاحظات: </span>{product.giftCard.note}</div>}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                لا توجد منتجات في هذا الطلب
              </div>
            )}
          </div>
        )}
      </div>

      {/* ملخص الطلب */}
      <div className="mt-8 border-t pt-6">
        <h3 className="text-xl font-bold mb-4">📋 ملخص الطلب</h3>
        <div className="bg-gray-50 p-6 rounded-lg space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="font-semibold text-lg">المعلومات الشخصية</h4>
              <div><span className="font-medium">الاسم: </span>{order.customerName}</div>
              <div><span className="font-medium">البريد الإلكتروني: </span>{order.email}</div>
              <div><span className="font-medium">رقم الهاتف: </span>{order.customerPhone}</div>
              <div><span className="font-medium">البلد: </span>{order.country}</div>
              <div><span className="font-medium">الولاية: </span>{order.wilayat}</div>
              {order.description && (
                <div className="mt-2">
                  <span className="font-medium">وصف العنوان: </span>
                  <p className="text-sm text-gray-600 mt-1">{order.description}</p>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-lg">تفاصيل الدفع</h4>
              {!isDeposit ? (
                <>
                  <div className="flex justify-between">
                    <span>سعر المنتجات:</span>
                    <span>{formatPrice(Number(order.amount) - Number(order.shippingFee || 0))} {currency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>رسوم الشحن:</span>
                    <span>{formatPrice(order.shippingFee || 0)} {currency}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2 font-bold text-lg">
                    <span>الإجمالي:</span>
                    <span>{formatPrice(order.amount)} {currency}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span>المقدم المدفوع:</span>
                    <span>{formatPrice(order.amount)} {currency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>المبلغ المتبقي:</span>
                    <span>{formatPrice(remaining)} {currency}</span>
                  </div>
                  <div className="text-xs text-gray-600 mt-2">
                    يشمل المبلغ المتبقي قيمة المنتجات بعد الخصومات ورسوم الشحن (إن وُجدت).
                  </div>
                </>
              )}
              <div className="flex justify-between border-t pt-2">
                <span>حالة الطلب:</span>
                <span className="font-semibold text-green-600">{order.status}</span>
              </div>
              <div className="flex justify-between">
                <span>تاريخ الطلب:</span>
                <span>{new Date(order.createdAt).toLocaleDateString('ar-OM')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 text-center">
        <button 
          onClick={() => navigate('/')}
          className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
        >
          العودة للرئيسية
        </button>
      </div>
    </section>
  );
};

export default PaymentSuccess;