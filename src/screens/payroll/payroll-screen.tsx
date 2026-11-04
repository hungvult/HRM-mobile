import React from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { MainTopBar } from "../../components/navigation/main-top-bar";
import { PeriodSelector } from "../../components/payroll/period-selector";
import { PayslipDetailView } from "../../components/payroll/payslip-detail-view";
import { usePayroll } from "../../hooks/use-payroll";
import { colors } from "../../constants";

/** Tab phiếu lương tải chi tiết theo tháng/năm đang chọn và luôn hiển thị các khoản tiền. */
export function PayrollScreen() {
  const payroll = usePayroll();
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.bgApp }}
      edges={["top"]}
    >
      <MainTopBar title="Phiếu lương cá nhân" />
      <PeriodSelector
        selectedYear={payroll.selectedYear}
        selectedMonth={payroll.selectedMonth}
        onSelectYear={payroll.setSelectedYear}
        onSelectMonth={payroll.setSelectedMonth}
      />
      {/* Phiếu dùng trực tiếp dữ liệu của kỳ đang chọn, không còn thao tác che tiền. */}
      <PayslipDetailView {...payroll} />
    </SafeAreaView>
  );
}
