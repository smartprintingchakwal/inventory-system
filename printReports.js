// Print Reports functionality
class PrintReporter {
    constructor() {
        this.printStyles = `
            <style>
                @media print {
                    body * {
                        visibility: hidden;
                    }
                    .print-section, .print-section * {
                        visibility: visible;
                    }
                    .print-section {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                        padding: 20px;
                    }
                    .no-print {
                        display: none !important;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        font-size: 12px;
                    }
                    th, td {
                        border: 1px solid #ddd;
                        padding: 8px;
                        text-align: left;
                    }
                    th {
                        background-color: #f8f9fa;
                        font-weight: bold;
                    }
                    .summary-box {
                        background-color: #f8f9fa;
                        padding: 15px;
                        border: 1px solid #dee2e6;
                        margin-bottom: 20px;
                        border-radius: 4px;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 20px;
                        border-bottom: 2px solid #333;
                        padding-bottom: 10px;
                    }
                    .footer {
                        text-align: center;
                        margin-top: 30px;
                        border-top: 1px solid #ddd;
                        padding-top: 10px;
                        font-size: 10px;
                        color: #666;
                    }
                }
            </style>
        `;
    }

    printSalesReport(salesData, options = {}) {
        const printContent = this.generateSalesReportHTML(salesData, options);
        this.openPrintWindow(printContent, 'Sales Report');
    }

    generateSalesReportHTML(salesData, options) {
        const summary = this.calculateSummary(salesData);
        const currentDate = new Date().toLocaleDateString();
        
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Sales Report - DreamArts ERP</title>
                ${this.printStyles}
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        margin: 0;
                        padding: 20px;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 30px;
                    }
                    .company-name {
                        font-size: 24px;
                        font-weight: bold;
                        color: #3b82f6;
                        margin-bottom: 5px;
                    }
                    .report-title {
                        font-size: 20px;
                        margin-bottom: 10px;
                    }
                    .date-range {
                        color: #666;
                        margin-bottom: 5px;
                    }
                    .generated-date {
                        color: #999;
                        font-size: 12px;
                    }
                    .summary-box {
                        background-color: #f8f9fa;
                        padding: 20px;
                        border: 1px solid #dee2e6;
                        margin-bottom: 20px;
                        border-radius: 6px;
                    }
                    .summary-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                        gap: 15px;
                    }
                    .summary-item {
                        text-align: center;
                    }
                    .summary-label {
                        font-size: 12px;
                        color: #666;
                        margin-bottom: 5px;
                    }
                    .summary-value {
                        font-size: 18px;
                        font-weight: bold;
                        color: #333;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 20px;
                    }
                    th {
                        background-color: #3b82f6;
                        color: white;
                        padding: 12px;
                        text-align: left;
                    }
                    td {
                        padding: 10px;
                        border-bottom: 1px solid #ddd;
                    }
                    tr:nth-child(even) {
                        background-color: #f8f9fa;
                    }
                    .text-right {
                        text-align: right;
                    }
                    .footer {
                        margin-top: 30px;
                        text-align: center;
                        color: #666;
                        font-size: 11px;
                        border-top: 1px solid #ddd;
                        padding-top: 10px;
                    }
                </style>
            </head>
            <body>
                <div class="print-section">
                    <div class="header">
                        <div class="company-name">DREAMARTS ERP</div>
                        <div class="report-title">SALES REPORT</div>
                        ${options.startDate && options.endDate ? 
                            `<div class="date-range">Date Range: ${options.startDate} to ${options.endDate}</div>` : ''}
                        <div class="generated-date">Generated: ${currentDate}</div>
                    </div>

                    <div class="summary-box">
                        <div class="summary-grid">
                            <div class="summary-item">
                                <div class="summary-label">Total Sales</div>
                                <div class="summary-value">${this.formatCurrency(summary.totalSales)}</div>
                            </div>
                            <div class="summary-item">
                                <div class="summary-label">Total Received</div>
                                <div class="summary-value">${this.formatCurrency(summary.totalReceived)}</div>
                            </div>
                            <div class="summary-item">
                                <div class="summary-label">Outstanding</div>
                                <div class="summary-value">${this.formatCurrency(summary.totalOutstanding)}</div>
                            </div>
                            <div class="summary-item">
                                <div class="summary-label">Number of Sales</div>
                                <div class="summary-value">${summary.totalCount}</div>
                            </div>
                        </div>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Customer</th>
                                <th>Product</th>
                                <th class="text-right">Amount</th>
                                <th class="text-right">Received</th>
                                <th class="text-right">Balance</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${salesData.map(sale => `
                                <tr>
                                    <td>${sale.date}</td>
                                    <td>${sale.customer}</td>
                                    <td>${sale.product || 'N/A'}</td>
                                    <td class="text-right">${this.formatCurrency(sale.amount)}</td>
                                    <td class="text-right">${this.formatCurrency(sale.received)}</td>
                                    <td class="text-right">${this.formatCurrency(sale.amount - sale.received)}</td>
                                    <td>${sale.amount === sale.received ? 'Paid' : 'Due'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>

                    <div class="footer">
                        Confidential - DreamArts ERP System | Page 1 of 1
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    openPrintWindow(content, title) {
        const printWindow = window.open('', '_blank', 'width=800,height=600');
        
        printWindow.document.write(content);
        printWindow.document.title = title;
        
        printWindow.document.close();
        
        // Wait for content to load before printing
        printWindow.onload = function() {
            printWindow.focus();
            printWindow.print();
            // printWindow.close(); // Uncomment to auto-close after printing
        };
    }

    calculateSummary(salesData) {
        return {
            totalSales: salesData.reduce((sum, sale) => sum + sale.amount, 0),
            totalReceived: salesData.reduce((sum, sale) => sum + sale.received, 0),
            totalOutstanding: salesData.reduce((sum, sale) => sum + (sale.amount - sale.received), 0),
            totalCount: salesData.length
        };
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-PK', { 
            style: 'currency', 
            currency: 'PKR',
            maximumFractionDigits: 0 
        }).format(amount);
    }

    // Additional print methods
    printPurchasesReport(purchasesData, options = {}) {
        const printContent = this.generatePurchasesReportHTML(purchasesData, options);
        this.openPrintWindow(printContent, 'Purchases Report');
    }

    printExpensesReport(expensesData, options = {}) {
        const printContent = this.generateExpensesReportHTML(expensesData, options);
        this.openPrintWindow(printContent, 'Expenses Report');
    }

    generatePurchasesReportHTML(purchasesData, options) {
        const summary = this.calculatePurchasesSummary(purchasesData);
        const currentDate = new Date().toLocaleDateString();
        
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Purchases Report - DreamArts ERP</title>
                ${this.printStyles}
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        margin: 0;
                        padding: 20px;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 30px;
                    }
                    .company-name {
                        font-size: 24px;
                        font-weight: bold;
                        color: #3b82f6;
                        margin-bottom: 5px;
                    }
                    .report-title {
                        font-size: 20px;
                        margin-bottom: 10px;
                    }
                    .date-range {
                        color: #666;
                        margin-bottom: 5px;
                    }
                    .generated-date {
                        color: #999;
                        font-size: 12px;
                    }
                    .summary-box {
                        background-color: #f8f9fa;
                        padding: 20px;
                        border: 1px solid #dee2e6;
                        margin-bottom: 20px;
                        border-radius: 6px;
                    }
                    .summary-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                        gap: 15px;
                    }
                    .summary-item {
                        text-align: center;
                    }
                    .summary-label {
                        font-size: 12px;
                        color: #666;
                        margin-bottom: 5px;
                    }
                    .summary-value {
                        font-size: 18px;
                        font-weight: bold;
                        color: #333;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 20px;
                    }
                    th {
                        background-color: #3b82f6;
                        color: white;
                        padding: 12px;
                        text-align: left;
                    }
                    td {
                        padding: 10px;
                        border-bottom: 1px solid #ddd;
                    }
                    tr:nth-child(even) {
                        background-color: #f8f9fa;
                    }
                    .text-right {
                        text-align: right;
                    }
                    .footer {
                        margin-top: 30px;
                        text-align: center;
                        color: #666;
                        font-size: 11px;
                        border-top: 1px solid #ddd;
                        padding-top: 10px;
                    }
                </style>
            </head>
            <body>
                <div class="print-section">
                    <div class="header">
                        <div class="company-name">DREAMARTS ERP</div>
                        <div class="report-title">PURCHASES REPORT</div>
                        ${options.startDate && options.endDate ? 
                            `<div class="date-range">Date Range: ${options.startDate} to ${options.endDate}</div>` : ''}
                        <div class="generated-date">Generated: ${currentDate}</div>
                    </div>

                    <div class="summary-box">
                        <div class="summary-grid">
                            <div class="summary-item">
                                <div class="summary-label">Total Purchases</div>
                                <div class="summary-value">${this.formatCurrency(summary.totalPurchases)}</div>
                            </div>
                            <div class="summary-item">
                                <div class="summary-label">Total Paid</div>
                                <div class="summary-value">${this.formatCurrency(summary.totalPaid)}</div>
                            </div>
                            <div class="summary-item">
                                <div class="summary-label">Outstanding</div>
                                <div class="summary-value">${this.formatCurrency(summary.totalOutstanding)}</div>
                            </div>
                            <div class="summary-item">
                                <div class="summary-label">Number of Purchases</div>
                                <div class="summary-value">${summary.totalCount}</div>
                            </div>
                        </div>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Supplier</th>
                                <th>Material</th>
                                <th class="text-right">Amount</th>
                                <th class="text-right">Paid</th>
                                <th class="text-right">Balance</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${purchasesData.map(purchase => `
                                <tr>
                                    <td>${purchase.date}</td>
                                    <td>${purchase.supplier}</td>
                                    <td>${purchase.material}</td>
                                    <td class="text-right">${this.formatCurrency(purchase.amount)}</td>
                                    <td class="text-right">${this.formatCurrency(purchase.paidAmount)}</td>
                                    <td class="text-right">${this.formatCurrency(purchase.amount - purchase.paidAmount)}</td>
                                    <td>${purchase.amount === purchase.paidAmount ? 'Paid' : 'Due'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>

                    <div class="footer">
                        Confidential - DreamArts ERP System | Page 1 of 1
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    generateExpensesReportHTML(expensesData, options) {
        const summary = this.calculateExpensesSummary(expensesData);
        const currentDate = new Date().toLocaleDateString();
        
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Expenses Report - DreamArts ERP</title>
                ${this.printStyles}
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        margin: 0;
                        padding: 20px;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 30px;
                    }
                    .company-name {
                        font-size: 24px;
                        font-weight: bold;
                        color: #3b82f6;
                        margin-bottom: 5px;
                    }
                    .report-title {
                        font-size: 20px;
                        margin-bottom: 10px;
                    }
                    .date-range {
                        color: #666;
                        margin-bottom: 5px;
                    }
                    .generated-date {
                        color: #999;
                        font-size: 12px;
                    }
                    .summary-box {
                        background-color: #f8f9fa;
                        padding: 20px;
                        border: 1px solid #dee2e6;
                        margin-bottom: 20px;
                        border-radius: 6px;
                    }
                    .summary-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                        gap: 15px;
                    }
                    .summary-item {
                        text-align: center;
                    }
                    .summary-label {
                        font-size: 12px;
                        color: #666;
                        margin-bottom: 5px;
                    }
                    .summary-value {
                        font-size: 18px;
                        font-weight: bold;
                        color: #333;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 20px;
                    }
                    th {
                        background-color: #3b82f6;
                        color: white;
                        padding: 12px;
                        text-align: left;
                    }
                    td {
                        padding: 10px;
                        border-bottom: 1px solid #ddd;
                    }
                    tr:nth-child(even) {
                        background-color: #f8f9fa;
                    }
                    .text-right {
                        text-align: right;
                    }
                    .footer {
                        margin-top: 30px;
                        text-align: center;
                        color: #666;
                        font-size: 11px;
                        border-top: 1px solid #ddd;
                        padding-top: 10px;
                    }
                </style>
            </head>
            <body>
                <div class="print-section">
                    <div class="header">
                        <div class="company-name">DREAMARTS ERP</div>
                        <div class="report-title">EXPENSES REPORT</div>
                        ${options.startDate && options.endDate ? 
                            `<div class="date-range">Date Range: ${options.startDate} to ${options.endDate}</div>` : ''}
                        <div class="generated-date">Generated: ${currentDate}</div>
                    </div>

                    <div class="summary-box">
                        <div class="summary-grid">
                            <div class="summary-item">
                                <div class="summary-label">Total Expenses</div>
                                <div class="summary-value">${this.formatCurrency(summary.totalExpenses)}</div>
                            </div>
                            <div class="summary-item">
                                <div class="summary-label">Number of Expenses</div>
                                <div class="summary-value">${summary.totalCount}</div>
                            </div>
                        </div>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Category</th>
                                <th>Description</th>
                                <th class="text-right">Amount</th>
                                <th>Account</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${expensesData.map(expense => `
                                <tr>
                                    <td>${expense.date}</td>
                                    <td>${expense.category}</td>
                                    <td>${expense.description}</td>
                                    <td class="text-right">${this.formatCurrency(expense.amount)}</td>
                                    <td>${expense.account}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>

                    <div class="footer">
                        Confidential - DreamArts ERP System | Page 1 of 1
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    calculatePurchasesSummary(purchasesData) {
        return {
            totalPurchases: purchasesData.reduce((sum, purchase) => sum + purchase.amount, 0),
            totalPaid: purchasesData.reduce((sum, purchase) => sum + purchase.paidAmount, 0),
            totalOutstanding: purchasesData.reduce((sum, purchase) => sum + (purchase.amount - purchase.paidAmount), 0),
            totalCount: purchasesData.length
        };
    }

    calculateExpensesSummary(expensesData) {
        const categoryBreakdown = {};
        
        expensesData.forEach(expense => {
            if (categoryBreakdown[expense.category]) {
                categoryBreakdown[expense.category] += expense.amount;
            } else {
                categoryBreakdown[expense.category] = expense.amount;
            }
        });

        return {
            totalExpenses: expensesData.reduce((sum, expense) => sum + expense.amount, 0),
            totalCount: expensesData.length,
            categoryBreakdown
        };
    }

    printCustomerStatement(customerData) {
        // Implementation for customer statements
    }

    printInventoryReport(inventoryData) {
        // Implementation for inventory reports
    }

    printFinancialStatement(financialData) {
        // Implementation for financial statements
    }
}

// Global instance
window.printReporter = new PrintReporter();
