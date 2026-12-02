"use client";

import React from "react";
import { Users, ShieldAlert } from "lucide-react";
import type { LockedGender } from "@/types/listings";

interface SharedRoomBadgeSource {
  capacity?: number;
  is_shared?: boolean;
  max_bookable_slots?: number;
  occupied_slots?: number | null;
  remaining_slots?: number | null;
  locked_gender?: LockedGender | null;
}

interface SharedRoomBadgesProps {
  room: SharedRoomBadgeSource;
  compact?: boolean;
}

/**
 * Renders shared-room occupancy ("1 of 2 beds left") and current gender-lock badges.
 */
export default function SharedRoomBadges({
  room,
  compact = false,
}: SharedRoomBadgesProps) {
  const isShared = Boolean(room.is_shared);
  const maxSlots = room.max_bookable_slots ?? room.capacity ?? 1;
  const hasSlotCounts =
    room.remaining_slots !== undefined && room.remaining_slots !== null;
  const remainingSlots = hasSlotCounts ? Number(room.remaining_slots) : null;
  const lockedGender = room.locked_gender;

  if (!isShared && !lockedGender && !hasSlotCounts) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {isShared && (
        <span
          className={`inline-flex items-center gap-1 rounded bg-[#eef2ff] border border-[#162b83]/20 font-montserrat font-bold uppercase text-[#162b83] ${
            compact ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-[10px]"
          }`}
        >
          <Users className={compact ? "w-2.5 h-2.5" : "w-3 h-3"} />
          Shared Room
        </span>
      )}

      {isShared && remainingSlots !== null && (
        <span
          className={`inline-flex items-center rounded font-montserrat font-bold ${
            compact ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-[10px]"
          } ${
            remainingSlots > 0
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {remainingSlots > 0
            ? `${remainingSlots} of ${maxSlots} ${
                maxSlots === 1 ? "bed" : "beds"
              } left`
            : `Full (0 of ${maxSlots} beds left)`}
        </span>
      )}

      {lockedGender === "male" && (
        <span
          className={`inline-flex items-center gap-1 rounded bg-blue-50 text-blue-800 border border-blue-200 font-montserrat font-bold ${
            compact ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-[10px]"
          }`}
        >
          <ShieldAlert className={compact ? "w-2.5 h-2.5" : "w-3 h-3"} />
          Male only (current stay)
        </span>
      )}

      {lockedGender === "female" && (
        <span
          className={`inline-flex items-center gap-1 rounded bg-pink-50 text-pink-800 border border-pink-200 font-montserrat font-bold ${
            compact ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-[10px]"
          }`}
        >
          <ShieldAlert className={compact ? "w-2.5 h-2.5" : "w-3 h-3"} />
          Female only (current stay)
        </span>
      )}

      {lockedGender === "mixed" && (
        <span
          className={`inline-flex items-center rounded bg-purple-50 text-purple-800 border border-purple-200 font-montserrat font-bold ${
            compact ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-[10px]"
          }`}
        >
          Mixed stay
        </span>
      )}
    </div>
  );
}
