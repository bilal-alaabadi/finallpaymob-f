import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getBaseUrl } from "../utils/baseURL";

const SuccessRedirect = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [countdown, setCountdown] = useState(3);
  const [status, setStatus] = useState('confirming'); // 'confirming', 'success', 'error'
  const [errorMessage, setErrorMessage] = useState('');

const client_reference_id = searchParams.get('client_reference_id');
const intention_id = searchParams.get('id'); // Use 'id' parameter instead
const params = {
  client_reference_id: searchParams.get('client_reference_id'),
  transaction_id: searchParams.get('id'), // This is 'id' from the URL
  success: searchParams.get('success'),
  pending: searchParams.get('pending'),
  amount_cents: searchParams.get('amount_cents'),
  hmac: searchParams.get('hmac')
};

  useEffect(() => {
    const confirmPayment = async () => {
      if (!client_reference_id || !intention_id) {
        setStatus('error');
        setErrorMessage('Missing payment parameters');
        return;
      }

      try {
        const response = await fetch(`${getBaseUrl()}/api/orders/confirm-payment`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(params),
        });

        const result = await response.json();
        console.log(result);
        
        if (result.success) {
          setStatus('success');
          // Start countdown only after successful confirmation
          const timer = setInterval(() => {
            setCountdown(prev => {
              if (prev <= 1) {
                clearInterval(timer);
             // Get parameters from URL for the success page
  const query = new URLSearchParams(window.location.search);
  const client_reference_id = query.get('client_reference_id');
  const transaction_id = query.get('id');
  
  // Redirect immediately to success page
  navigate(`/success?client_reference_id=${client_reference_id}&id=${transaction_id}&pending=${params.pending}&success=${params.success}`, { 
                  state: { 
                    order: result.order,
                    message: 'تم تأكيد الدفع بنجاح!'
                  }
                });
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        } else {
          setStatus('error');
          setErrorMessage(result.error || 'Payment confirmation failed');
        }
      } catch (error) {
        console.error('Error confirming payment:', error);
        setStatus('error');
        setErrorMessage('Failed to confirm payment. Please contact support.');
      }
    };

    confirmPayment();
  }, [client_reference_id, intention_id, navigate]);

  // Loading state
  if (status === 'confirming') {
    return (
      <div className="flex flex-col items-center justify-center mt-40 bg-white px-4 text-center">
        {/* Loading Spinner */}
        <div className="bg-blue-100 rounded-full p-6 mb-4">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>

        {/* Text */}
        <h1 className="text-3xl font-bold text-blue-700 mb-2">جاري تأكيد الدفع</h1>
        <p className="text-gray-600 mb-4">نحن نؤكد عملية الدفع الخاصة بك...</p>
      </div>
    );
  }

  // Error state
  if (status === 'error') {
    return (
      <div className="flex flex-col items-center justify-center mt-40 bg-white px-4 text-center">
        {/* Error Icon */}
        <div className="bg-red-100 rounded-full p-6 mb-4">
          <svg className="w-16 h-16 text-red-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>

        {/* Text */}
        <h1 className="text-3xl font-bold text-red-700 mb-2">خطأ في الدفع</h1>
        <p className="text-gray-600 mb-4">{errorMessage}</p>

        {/* Action Buttons */}
        <div className="flex gap-4 mt-6">
          <button 
            onClick={() => navigate('/checkout')}
            className="bg-red-600 text-white px-6 py-2 rounded-md hover:bg-red-700 transition-colors"
          >
            العودة إلى الدفع
          </button>
          <button 
            onClick={() => navigate('/')}
            className="bg-gray-600 text-white px-6 py-2 rounded-md hover:bg-gray-700 transition-colors"
          >
            العودة للرئيسية
          </button>
        </div>

        {/* Footer */}
        <div className="mt-12 text-xs text-gray-500">
          <p className="mb-2">
            مدعوم بواسطة <strong className="text-blue-600">Paymob</strong>
          </p>
          <div className="bg-gray-100 px-4 py-2 rounded-md inline-block">
            <span className="text-gray-700">رقم الطلب: {client_reference_id}</span>
          </div>
        </div>
      </div>
    );
  }

  // Success state
  return (
    <div className="flex flex-col items-center justify-center mt-40 bg-white px-4 text-center">
      {/* Success Icon */}
      <div className="bg-green-100 rounded-full p-6 mb-4">
        <svg className="w-16 h-16 text-green-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>

      {/* Text */}
      <h1 className="text-3xl font-bold text-green-700 mb-2">تم الدفع بنجاح</h1>
      <p className="text-gray-600 mb-4">تمت عملية الدفع وتأكيد طلبك بنجاح.</p>

      {/* Countdown */}
      <p className="text-gray-500 text-sm mb-10">
        جاري التوجيه إلى تفاصيل الطلب خلال {countdown} ثانية{countdown !== 1 && ''}...
      </p>

      {/* Manual Redirect Button */}
      <button 
        onClick={() => navigate('/success', { 
          state: { message: 'تم تأكيد الدفع بنجاح!' }
        })}
        className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition-colors mb-6"
      >
        الانتقال الآن
      </button>

      {/* Footer */}
      <div className="mt-auto text-xs text-gray-500">
        <p className="mb-2">
          مدعوم بواسطة <strong className="text-blue-600">Paymob</strong>
        </p>
        <div className="bg-gray-100 px-4 py-2 rounded-md inline-block">
          <span className="text-gray-700">رقم الطلب: {client_reference_id}</span>
        </div>
      </div>
    </div>
  );
};

export default SuccessRedirect;