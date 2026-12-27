'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { useTranslations } from 'next-intl';

export default function CompleteProfilePage() {
 const router = useRouter();
 const t = useTranslations('parentPages.completeProfile');
 const tCommon = useTranslations('common');
 const [loading, setLoading] = useState(false);
 const [formData, setFormData] = useState({
 avatarUrl: '',
 dateOfBirth: '',
 phone: '',
 address: '',
 school: '',
 schoolYear: '',
 fatherName: '', // Usually we would look up a parent by phone/email, but for simplicity here we just ask for their info
 fatherPhone: '',
 motherName: '',
 motherPhone: '',
 });

 const handleSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 setLoading(true);

 try {
 // Assuming we have the backend endpoint /api/users/complete-profile
 // In a real app, we'd also hit an endpoint to handle creating the family relations
 const res = await fetch('/api/users/complete-profile', {
 method: 'PATCH',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify(formData),
 });

  if (res.ok) {
    // Refresh the token to update isProfileComplete status
    await fetch('/api/auth/refresh');
    // Force reload to update session cookies or redirect
    window.location.href = '/student/dashboard';
  } else {
    alert(t('failed'));
  }
 } catch (error) {
 console.error(error);
 alert(t('error'));
 } finally {
 setLoading(false);
 }
 };

 const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
 setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
 };

 return (
 <div className="max-w-2xl mx-auto p-6 bg-white rounded-xl shadow-lg mt-10">
 <h1 className="text-2xl font-bold mb-6 text-gray-900 ">{t('title')}</h1>
 <p className="text-gray-600 mb-8">
 {t('intro', { appName: tCommon('appName') })}
 </p>

 <form onSubmit={handleSubmit} className="space-y-6">
 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
 {/* Personal Info */}
 <div className="space-y-4">
 <h2 className="text-lg font-semibold text-gray-900 ">{t('personalInfo')}</h2>
 <div>
 <label className="block text-sm font-medium text-gray-700 ">{t('dateOfBirth')}</label>
 <input type="date" name="dateOfBirth" required onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 ">{t('phone')}</label>
 <input type="tel" name="phone" required onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 ">{t('address')}</label>
 <input type="text" name="address" required onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm " />
 </div>
 </div>

 {/* Education */}
 <div className="space-y-4">
 <h2 className="text-lg font-semibold text-gray-900 ">{t('education')}</h2>
 <div>
 <label className="block text-sm font-medium text-gray-700 ">{t('school')}</label>
 <input type="text" name="school" required onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 ">{t('schoolYear')}</label>
 <input type="text" name="schoolYear" required onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm " />
 </div>
 </div>

 {/* Family */}
 <div className="space-y-4 md:col-span-2">
 <h2 className="text-lg font-semibold text-gray-900 ">{t('familyInfo')}</h2>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div>
 <label className="block text-sm font-medium text-gray-700 ">{t('fatherName')}</label>
 <input type="text" name="fatherName" required onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 ">{t('fatherPhone')}</label>
 <input type="tel" name="fatherPhone" required onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 ">{t('motherName')}</label>
 <input type="text" name="motherName" required onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 ">{t('motherPhone')}</label>
 <input type="tel" name="motherPhone" required onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm " />
 </div>
 </div>
 </div>
 </div>

 <div className="pt-6 border-t border-gray-200 flex justify-end">
 <Button type="submit" disabled={loading} className="w-full sm:w-auto">
 {loading ? t('saving') : t('submit')}
 </Button>
 </div>
 </form>
 </div>
 );
}
