
import React, { useState } from 'react';
import { User } from '../types';
import { UserPlus, Edit3, Trash2, Save, X, Key, ShieldCheck } from 'lucide-react';

interface UserManagementProps {
  users: User[];
  onUpdateUsers: (users: User[]) => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({ users, onUpdateUsers }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<User | null>(null);

  const handleEdit = (user: User) => {
    setEditingId(user.dni);
    setEditForm({ ...user });
  };

  const handleSave = () => {
    if (editForm) {
      const newUsers = users.map(u => u.dni === editingId ? editForm : u);
      onUpdateUsers(newUsers);
      setEditingId(null);
      setEditForm(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div className="bg-gradient-to-r from-[#0a1f3c] to-[#061428] p-8 rounded-3xl text-white shadow-xl flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black uppercase italic tracking-tighter">Gestión de Accesos</h2>
          <p className="text-sky-200 text-xs mt-1">Administra los perfiles y credenciales de acceso a MOBE Intelligence.</p>
        </div>
        <ShieldCheck size={40} className="opacity-20" />
      </div>

      <div className="bg-sky-50 border-l-4 border-sky-400 p-4 rounded-r-xl flex items-center gap-3 text-sky-800 text-xs font-bold shadow-sm">
        <ShieldCheck size={20} className="text-sky-600" />
        <p>
          Entorno demostrativo con control de acceso por roles (Dirección, Gestión Humana y Finanzas).
          <br/>
          Todas las credenciales mostradas son ficticias y de uso exclusivo para la demo comercial.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">DNI / Usuario</th>
              <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Nombre Completo</th>
              <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Contraseña</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {users.map(user => (
              <tr key={user.dni} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4">
                  <span className="font-bold text-[#0a1f3c]">{user.dni}</span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-gray-600">{user.nombre}</span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-gray-400 font-mono">{user.password}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
