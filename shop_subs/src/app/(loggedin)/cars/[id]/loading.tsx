import DetailPageLoading from "@/components/detail-page-loading";

export default function CarLoading() {
  return (
    <DetailPageLoading
      label='Loading vehicle'
      mainTitle='History'
      sideTitles={["Vehicle", "Customer"]}
    />
  );
}
