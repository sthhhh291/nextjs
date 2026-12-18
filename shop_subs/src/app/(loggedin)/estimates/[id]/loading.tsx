import DetailPageLoading from "@/components/detail-page-loading";

export default function EstimateLoading() {
  return (
    <DetailPageLoading
      label='Loading estimate'
      sideTitles={["Totals", "Customer", "Vehicle"]}
    />
  );
}
