export const STAFF_TYPES=['lanternmap:branch_staff','lanternmap:guard_staff','lanternmap:roadguard_spear'];
export const isStaff=x=>STAFF_TYPES.includes(x);

export const staffDamage=x=>x==='lanternmap:roadguard_spear'?3:isStaff(x)?2:1;
