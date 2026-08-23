import React, { useState } from "react";
import { Shield, Edit2, Eye } from "lucide-react";

export type RoleDefinition = {
  role: string;
  role_label: string;
  dept: string;
  color: string;
  icon: any;
};

export const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    role: "admin",
    role_label: "Admin",
    dept: "Management",
    color: "text-red-400",
    icon: Shield
  },
  {
    role: "editor",
    role_label: "Editor",
    dept: "Operations",
    color: "text-blue-400",
    icon: Edit2
  },
  {
    role: "viewer",
    role_label: "Viewer",
    dept: "Observation",
    color: "text-gray-400",
    icon: Eye
  }
];

export function RoleSwitcher({ currentRole, onRoleChange }: { currentRole: string, onRoleChange: (r: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const current = ROLE_DEFINITIONS.find((r) => r.role === currentRole) || ROLE_DEFINITIONS[0];
  const Icon = current.icon;

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 bg-[#28292a] hover:bg-[#333538] border border-[#3c4043] rounded-xl text-xs font-medium text-white transition-all"
      >
        <Icon className={`w-3.5 h-3.5 ${current.color}`} />
        <span>{current.role_label}</span>
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-48 bg-[#1e1f20] border border-[#3c4043] rounded-xl shadow-2xl py-1 z-50">
          {ROLE_DEFINITIONS.map((r) => {
            const RIcon = r.icon;
            return (
              <button
                key={r.role}
                onClick={() => {
                  onRoleChange(r.role);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-[#28292a] transition-colors ${currentRole === r.role ? 'bg-[#28292a] text-white' : 'text-[#c4c7c5]'}`}
              >
                <div className="flex items-center gap-2">
                  <RIcon className={`w-3.5 h-3.5 ${r.color}`} />
                  <span>{r.role_label}</span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  );
}
