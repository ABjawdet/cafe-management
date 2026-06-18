import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, RefreshCw, Database, Settings2, CheckCircle2, AlertCircle, Upload, Cloud, FileJson } from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { isOnline, testConnection } from '../lib/clientDb';

export const FirebaseSettings: React.FC<{
  onSyncNow?: () => Promise<void>;
  isSyncing?: boolean;
  syncSuccessMessage?: string;
}> = ({ onSyncNow, isSyncing, syncSuccessMessage }) => {
  const [online, setOnline] = useState(isOnline());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'idle' | 'success' | 'fail'>('idle');
  const [showConfig, setShowConfig] = useState(false);
  const [configStr, setConfigStr] = useState(JSON.stringify(firebaseConfig, null, 2));

  useEffect(() => {
    const interval = setInterval(() => setOnline(isOnline()), 5000);
    return () => clearInterval(interval);
  }, []);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult('idle');
    try {
      await testConnection();
      setTestResult('success');
    } catch {
      setTestResult('fail');
    }
    setTesting(false);
  };

  const handleSaveConfig = () => {
    try {
      const parsed = JSON.parse(configStr);
      localStorage.setItem('cafe_firebase_config_override', configStr);
      setShowConfig(false);
      alert('تم حفظ الإعدادات. أعد تحميل الصفحة لتطبيق التغييرات.');
    } catch {
      alert('خطأ في تنسيق JSON. يرجى التحقق من صحة البيانات.');
    }
  };

  const handleResetConfig = () => {
    localStorage.removeItem('cafe_firebase_config_override');
    setConfigStr(JSON.stringify(firebaseConfig, null, 2));
    alert('تم إعادة تعيين الإعدادات الافتراضية.');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 text-indigo-100">
      {/* Connection Status */}
      <div className={`p-6 rounded-2xl border shadow-lg ${online ? 'bg-[#0f1a14] border-emerald-900/60' : 'bg-[#1a0f0f] border-rose-900/60'}`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            {online ? (
              <div className="p-2.5 bg-emerald-600/20 rounded-xl border border-emerald-600/30">
                <Wifi size={24} className="text-emerald-400" />
              </div>
            ) : (
              <div className="p-2.5 bg-rose-600/20 rounded-xl border border-rose-600/30">
                <WifiOff size={24} className="text-rose-400" />
              </div>
            )}
            <div>
              <div className={`text-lg font-bold ${online ? 'text-emerald-400' : 'text-rose-400'}`}>
                {online ? 'متصل بقاعدة البيانات' : 'غير متصل'}
              </div>
              <div className="text-[10px] text-indigo-400/70">
                {online ? 'المزامنة مع Firebase تعمل بشكل طبيعي' : 'في وضع العمل دون اتصال - سيتم المزامنة تلقائياً عند الاتصال'}
              </div>
            </div>
          </div>

          <button
            onClick={handleTestConnection}
            disabled={testing}
            className="px-4 py-2 bg-[#141c2c] border border-indigo-900/60 rounded-xl text-xs font-bold text-indigo-300 hover:bg-indigo-950/60 transition-all flex items-center gap-1.5"
          >
            <RefreshCw size={12} className={testing ? 'animate-spin' : ''} />
            اختبار الاتصال
          </button>
        </div>

        {testResult !== 'idle' && (
          <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
            testResult === 'success' ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-900/40' : 'bg-rose-950/50 text-rose-400 border border-rose-900/40'
          }`}>
            {testResult === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            {testResult === 'success' ? 'الاتصال بقاعدة البيانات ناجح ✓' : 'فشل الاتصال - تحقق من إعدادات Firebase'}
          </div>
        )}
      </div>

      {/* Sync Controls */}
      <div className="bg-[#141c2c] p-6 rounded-2xl border border-indigo-900/60 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Cloud size={18} className="text-indigo-400" />
            <span className="text-sm font-bold text-white">التحكم بالمزامنة</span>
          </div>
          {syncSuccessMessage && (
            <span className="text-[10px] text-emerald-400 bg-emerald-950/40 px-2 py-1 rounded-lg border border-emerald-900/40">
              {syncSuccessMessage}
            </span>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onSyncNow}
            disabled={isSyncing || !online}
            className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              !online
                ? 'bg-slate-900 text-slate-600 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md'
            }`}
          >
            <Upload size={14} className={isSyncing ? 'animate-bounce' : ''} />
            {isSyncing ? 'جارٍ المزامنة...' : 'مزامنة جميع البيانات مع Firebase'}
          </button>
        </div>
      </div>

      {/* Firebase Configuration */}
      <div className="bg-[#0c1220] p-6 rounded-2xl border border-indigo-900/60 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Settings2 size={18} className="text-indigo-400" />
            <span className="text-sm font-bold text-white">إعدادات Firebase</span>
          </div>
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="px-3 py-1.5 text-[10px] font-bold text-indigo-400 bg-indigo-950/40 rounded-lg border border-indigo-900/40 hover:bg-indigo-950/70 transition-all"
          >
            {showConfig ? 'إخفاء الإعدادات' : 'عرض الإعدادات'}
          </button>
        </div>

        {showConfig && (
          <div className="space-y-3">
            <div className="p-3 bg-[#050810] rounded-xl border border-indigo-950/70">
              <div className="flex items-center gap-1.5 mb-2">
                <FileJson size={12} className="text-indigo-400" />
                <span className="text-[10px] font-bold text-indigo-400">تهيئة الاتصال (JSON)</span>
              </div>
              <textarea
                value={configStr}
                onChange={e => setConfigStr(e.target.value)}
                className="w-full h-48 bg-[#020408] text-[10px] font-mono text-emerald-400 border border-indigo-950/60 rounded-lg p-3 focus:outline-none focus:border-indigo-500"
                dir="ltr"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSaveConfig}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all"
              >
                حفظ الإعدادات
              </button>
              <button
                onClick={handleResetConfig}
                className="px-4 py-2 bg-[#1a1414] text-rose-400 border border-rose-900/40 hover:bg-rose-950 text-xs font-bold rounded-xl transition-all"
              >
                إعادة تعيين
              </button>
            </div>
          </div>
        )}
      </div>

      {/* How to connect Android */}
      <div className="bg-[#14221c] p-6 rounded-2xl border border-emerald-900/60 shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <Database size={18} className="text-emerald-400" />
          <span className="text-sm font-bold text-white">ربط تطبيق Android</span>
        </div>
        <div className="space-y-3 text-xs text-indigo-300 leading-relaxed">
          <p>لمزامنة تطبيق Android مع هذا النظام، اتبع الخطوات التالية:</p>
          <ol className="list-decimal list-inside space-y-1 mr-4 text-indigo-400/80">
            <li>حمّل تطبيق "كافيه الزعيم" من متجر Google Play على جهاز Android</li>
            <li>في التطبيق، اذهب إلى <span className="font-bold text-white">الإعدادات ← ربط بقاعدة البيانات</span></li>
            <li>أدخل نفس بيانات Firebase الموجودة في الإعدادات أعلاه</li>
            <li>تأكد من أن جهاز Android متصل بالإنترنت</li>
            <li>سيتم مزامنة جميع البيانات (الطلبات، المبيعات، المخزون) تلقائياً</li>
          </ol>
          <div className="bg-emerald-950/30 p-3 rounded-xl border border-emerald-900/40 mt-3">
            <p className="text-[10px] text-emerald-400 font-bold">ملاحظة: جميع التغييرات التي تجريها على هذا الموقع تنعكس فوراً على تطبيق Android والعكس، لأن الطرفين يشتركان في نفس قاعدة Firebase.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
