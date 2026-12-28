export type PublicScreenSearchParams = Record<
  string,
  string | string[] | undefined
>;

export type PublicScreenProps = {
  viewer?: boolean;
  searchParams?: PublicScreenSearchParams;
};
