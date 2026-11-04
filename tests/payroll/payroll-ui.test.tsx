import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock(
  "react-native",
  async () => (await import("./mobile-ui-mock")).nativeUI,
);
vi.mock("react-native-safe-area-context", async () => ({
  SafeAreaView: (await import("./mobile-ui-mock")).nativeUI.SafeAreaView,
}));
vi.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
vi.mock("@/services", () => ({
  payrollService: {
    getMyPayslipByPeriod: vi.fn(),
    getMyPayslipDetail: vi.fn(),
  },
}));
vi.mock("@/components/navigation/main-top-bar", () => ({
  MainTopBar: ({ title }: { title: string }) => <span>{title}</span>,
}));
vi.mock("expo-router", () => ({
  useLocalSearchParams: () => ({ payrollRunId: "88" }),
  useRouter: () => ({ back: vi.fn() }),
}));
import { payrollService } from "@/services";
import { PayrollScreen } from "@/screens/payroll/payroll-screen";
import { PayslipDetailScreen } from "@/screens/payroll/payslip-detail-screen";
import { NetSalaryCard } from "@/components/payroll/net-salary-card";
import { formatCurrency } from "@/utils/formatters";
import { mockDetailData } from "./fixtures";

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(payrollService.getMyPayslipByPeriod).mockResolvedValue(
    mockDetailData,
  );
  vi.mocked(payrollService.getMyPayslipDetail).mockResolvedValue(
    mockDetailData,
  );
});
afterEach(cleanup);

describe("UC019 UI", () => {
  // Mở tab phải thấy ngay số tiền API trả về; không còn thao tác che tiền.
  it("hiển thị mọi khoản tiền trực tiếp và không còn nút ẩn hiện", async () => {
    const { container } = render(<PayrollScreen />);
    await screen.findByText("Nguyễn Văn An");
    expect(screen.getByText("Bảng kê khấu trừ")).toBeTruthy();
    expect(payrollService.getMyPayslipDetail).not.toHaveBeenCalled();
    for (const value of Object.values(mockDetailData.amounts))
      expect(container.textContent).toContain(formatCurrency(value));
    expect(screen.queryByRole("button", { name: /Ẩn|Hiện/ })).toBeNull();
    expect(screen.queryByText("Số tiền đã ẩn")).toBeNull();
    expect(container.textContent).toContain(
      formatCurrency(-mockDetailData.amounts.earnedDeduction),
    );
    expect(container.textContent).toContain(
      formatCurrency(mockDetailData.amounts.netSalary),
    );
  });

  it("đổi tháng không giữ tiền cũ dưới lựa chọn kỳ mới", async () => {
    const { container } = render(<PayrollScreen />);
    await screen.findByText("Nguyễn Văn An");
    vi.mocked(payrollService.getMyPayslipByPeriod).mockReturnValue(
      new Promise(() => {}),
    );
    const today = new Date();
    const month = today.getMonth() === 0 ? 2 : 1;
    fireEvent.click(
      screen.getByRole("button", {
        name: `Tháng ${month}, năm ${today.getFullYear()}`,
      }),
    );
    await waitFor(() =>
      expect(container.textContent).not.toContain(
        formatCurrency(mockDetailData.amounts.netSalary),
      ),
    );
    expect(
      screen
        .getByRole("button", {
          name: `Tháng ${month}, năm ${today.getFullYear()}`,
        })
        .getAttribute("aria-pressed"),
    ).toBe("true");
  });

  // Route theo ID vẫn lấy đúng phiếu và hiển thị tiền như tab chọn kỳ.
  it("route cũ vẫn tải theo ID đợt lương và hiển thị tiền trực tiếp", async () => {
    const { container } = render(<PayslipDetailScreen />);
    await screen.findByText("Nguyễn Văn An");
    expect(payrollService.getMyPayslipDetail).toHaveBeenCalledWith(88);
    expect(screen.queryByRole("button", { name: /Ẩn|Hiện/ })).toBeNull();
    expect(container.textContent).toContain(
      formatCurrency(mockDetailData.amounts.netSalary),
    );
  });

  // Thẻ tổng hợp vẫn mở chi tiết được sau khi bỏ nút con mắt.
  it("thẻ thực lĩnh luôn hiện tiền và giữ thao tác xem chi tiết", () => {
    const onPressDetail = vi.fn();
    render(
      <NetSalaryCard
        payslip={{
          payrollRunId: mockDetailData.payrollRunId,
          ...mockDetailData.period,
          publishedAt: mockDetailData.publishedAt,
          netSalary: mockDetailData.amounts.netSalary,
        }}
        onPressDetail={onPressDetail}
      />,
    );
    expect(
      screen.getByText(formatCurrency(mockDetailData.amounts.netSalary)),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Ẩn|Hiện/ })).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: /Xem chi tiết phiếu lương/ }),
    );
    expect(onPressDetail).toHaveBeenCalledTimes(1);
  });
});

it.each([
  [
    "PAYSLIP_NOT_FOUND",
    "Chưa có phiếu lương",
    "Chưa có phiếu lương cho kỳ đã chọn.",
  ],
  [
    "PAYSLIP_NOT_AVAILABLE",
    "Phiếu lương chưa công bố",
    "Phiếu lương kỳ này chưa được công bố.",
  ],
])(
  "tab hiển thị đúng trạng thái API thực tế %s và không giữ tiền",
  async (code, title, message) => {
    vi.mocked(payrollService.getMyPayslipByPeriod).mockRejectedValue({
      code,
      status: 404,
    });
    const { container } = render(<PayrollScreen />);
    await screen.findByText(title);
    expect(screen.getByText(message)).toBeTruthy();
    expect(container.textContent).not.toContain(
      formatCurrency(mockDetailData.amounts.netSalary),
    );
  },
);

it.each([2000, 2100])("bộ chọn năm dừng ở giới hạn API %s", async (year) => {
  const { PeriodSelector } =
    await import("@/components/payroll/period-selector");
  const select = vi.fn();
  render(
    <PeriodSelector
      selectedYear={year}
      selectedMonth={11}
      onSelectYear={select}
      onSelectMonth={vi.fn()}
    />,
  );
  const direction = year === 2000 ? "Năm trước" : "Năm sau";
  fireEvent.click(screen.getByRole("button", { name: direction }));
  expect(select).not.toHaveBeenCalled();
});
