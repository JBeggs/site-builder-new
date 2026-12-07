export type CustomerProfile = {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  isStoreOwner: boolean;
};

export type CustomerSavedAddress = {
  street: string;
  suburb?: string;
  city: string;
  province?: string;
  postalCode: string;
  country: string;
};

export type CustomerSession = {
  access: string;
  refresh: string;
  profile: CustomerProfile;
  companyId: string;
  companySlug: string;
};