import DetailPageLoading from "@/components/detail-page-loading";

export default function CustomerLoading() {
  return (
    <DetailPageLoading
      label='Loading customer'
      mainTitle='Recent work'
      sideTitles={["Contact"]}
    />
  );
}
