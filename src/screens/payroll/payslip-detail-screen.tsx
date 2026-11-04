import React from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { usePayslipDetail } from "../../hooks/use-payroll";
import { PayslipDetailView } from "../../components/payroll/payslip-detail-view";
import { colors } from "../../constants";

/** Mở phiếu theo payrollRunId (ID đợt lương) và hiển thị số tiền như tab chọn kỳ; không ghi DB. */
export function PayslipDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ payrollRunId?: string }>();
  const runId = params.payrollRunId ? Number(params.payrollRunId) : null;
  const resource = usePayslipDetail(runId);
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.bgApp }}
      edges={["bottom"]}
    >
      {/* Dùng lại dữ liệu theo ID và nút quay lại; mọi khoản tiền luôn được hiển thị. */}
      <PayslipDetailView onBack={() => router.back()} {...resource} />
    </SafeAreaView>
  );
}
