"use client";

import React, { useState } from "react";
import { Terminal, Wrench, Building2, Train, Compass, Check, Edit2, Shield, User } from "lucide-react";

export type RoleDefinition = {
  role: string;
  role_label: string;
  dept: string;
  color: string;
  bgColor: string;
  borderColor: string;
  activeBg: string;
  agents: string[];
  tools: string[];
  icon: React.ComponentType<{ className?: string }>;
};

export const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    role: "section_controller",
    role_label: "Control Room Operator",
    dept: "Traffic Control Office (COA)",
    color: "text-[#fdd663]",
    bgColor: "bg-[#4d3b00]/30",
    borderColor: "border-[#fdd663]/30",
    activeBg: "bg-[#4d3b00] border-[#fdd663] text-[#fdd663]",
    agents: ["control_agent", "decision_agent"],
    tools: ["get_coa_status", "get_cms_crew_info", "get_rtis_tracking"],
    icon: Terminal
  },
  {
    role: "cw_txr",
    role_label: "Maintenance Engineer",
    dept: "Carriage & Wagon (C&W TXR)",
    color: "text-[#8ab4f8]",
    bgColor: "bg-[#1a3b68]/30",
    borderColor: "border-[#8ab4f8]/30",
    activeBg: "bg-[#1a3b68] border-[#8ab4f8] text-[#8ab4f8]",
    agents: ["maintenance_agent"],
    tools: ["query_lhb_manual", "query_cmm_registry"],
    icon: Wrench
  },
  {
    role: "station_master",
    role_label: "Station Master (TDL)",
    dept: "Tundla Junction Station Office",
    color: "text-[#81c995]",
    bgColor: "bg-[#143d22]/30",
    borderColor: "border-[#81c995]/30",
    activeBg: "bg-[#143d22] border-[#81c995] text-[#81c995]",
    agents: ["control_agent"],
    tools: ["get_coa_status", "get_rtis_tracking"],
    icon: Building2
  },
  {
    role: "loco_pilot",
    role_label: "Loco Pilot",
    dept: "Locomotive Operations (Train 12004)",
    color: "text-[#f28b82]",
    bgColor: "bg-[#5c1d1d]/30",
    borderColor: "border-[#f28b82]/30",
    activeBg: "bg-[#5c1d1d] border-[#f28b82] text-[#f28b82]",
    agents: ["loco_agent"],
    tools: ["get_kavach_telemetry", "query_lhb_manual"],
    icon: Train
  },
  {
    role: "strategy_director",
    role_label: "Operations Director",
    dept: "Zonal Headquarters Operations",
    color: "text-[#c58af9]",
    bgColor: "bg-[#3c1e5a]/30",
    borderColor: "border-[#c58af9]/30",
    activeBg: "bg-[#3c1e5a] border-[#c58af9] text-[#c58af9]",
    agents: ["loco_agent", "control_agent", "maintenance_agent", "decision_agent"],
    tools: ["get_coa_status", "query_cmm_registry", "get_kavach_telemetry"],
    icon: Compass
  }
];

export type UserSessionProfile = {
  id: string;
  name: string;
  role: string;
  role_label: string;
  dept: string;
  color: string;
  bgColor: string;
  borderColor: string;
  agents: string[];
  tools: string[];
  icon: React.ComponentType<{ className?: string }>;
};

interface RoleSwitcherProps {
  currentProfile: UserSessionProfile;
  onChangeProfile: (profile: UserSessionProfile) => void;
  compact?: boolean;
}

export function RoleSwitcher({ currentProfile, onChangeProfile, compact = false }: RoleSwitcherProps) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(currentProfile.name);

  const handleNameSave = () => {
    if (tempName.trim()) {
      onChangeProfile({ ...currentProfile, name: tempName.trim() });
    }
    setIsEditingName(false);
  };

  const handleRoleChange = (roleDef: RoleDefinition) => {
    onChangeProfile({
      ...currentProfile,
      role: roleDef.role,
      role_label: roleDef.role_label,
      dept: roleDef.dept,
      color: roleDef.color,
      bgColor: roleDef.bgColor,
      borderColor: roleDef.borderColor,
      agents: roleDef.agents,
      tools: roleDef.tools,
      icon: roleDef.icon
    });
  };

  const ProfileIcon = currentProfile.icon || User;

  if (compact) {
    return (
      <div className="flex items-center gap-2 px-3.5 py-1.5 bg-[#28292a] border border-[#3c4043] rounded-full">
        <ProfileIcon className={`w-3.5 h-3.5 ${currentProfile.color}`} />
        <span className="text-xs font-medium text-white">{currentProfile.name}</span>
        <span className="text-xs text-[#8e918f]">·</span>
        <span className="text-xs text-[#c4c7c5]">{currentProfile.role_label}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 bg-[#28292a] p-1.5 rounded-full border border-[#3c4043]">
      {/* Dynamic Name Editor */}
      <div className="flex items-center gap-2 px-3 py-1.5 bg-[#1e1f20] border border-[#3c4043] rounded-full text-xs">
        <User className="w-3.5 h-3.5 text-[#8ab4f8]" />
        {isEditingName ? (
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleNameSave();
                if (e.key === "Escape") setIsEditingName(false);
              }}
              autoFocus
              className="bg-[#131314] text-white text-xs px-2.5 py-0.5 rounded-full border border-[#8ab4f8] focus:outline-none w-32"
            />
            <button
              onClick={handleNameSave}
              className="text-[#81c995] hover:text-white p-0.5"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="text-[#e3e3e3] font-medium">{currentProfile.name}</span>
            <button
              onClick={() => {
                setTempName(currentProfile.name);
                setIsEditingName(true);
              }}
              title="Edit Operator Name"
              className="text-[#8e918f] hover:text-[#8ab4f8] transition-colors"
            >
              <Edit2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Role Picker (Google Material Chips) */}
      <div className="flex flex-wrap gap-1">
        {ROLE_DEFINITIONS.map((r) => {
          const isSelected = r.role === currentProfile.role;
          const IconComp = r.icon;
          return (
            <button
              key={r.role}
              onClick={() => handleRoleChange(r)}
              title={`${r.role_label} (${r.dept})`}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                isSelected
                  ? `${r.activeBg} font-semibold shadow-sm`
                  : "text-[#c4c7c5] hover:text-white hover:bg-[#333538] border border-transparent"
              }`}
            >
              <IconComp className={`w-3.5 h-3.5 ${isSelected ? "" : r.color}`} />
              <span>{r.role_label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
