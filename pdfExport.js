// PDF Export functionality for sales reports
class PDFExporter {
    constructor() {
        // Load jsPDF library dynamically
        this.loadJSPDF();
    }

    loadJSPDF() {
        // Check if jsPDF is already loaded
        if (typeof window.jspdf !== 'undefined') {
            return;
        }

        // Load jsPDF from CDN
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script.onload = () => {
            console.log('jsPDF loaded successfully');
        };
        document.head.appendChild(script);
    }

    async exportSalesReport(salesData, options = {}) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Set document properties
        doc.setProperties({
            title: 'Sales Report',
            subject: 'Sales Data Export',
            author: 'DreamArts ERP',
            keywords: 'sales, report, export',
            creator: 'DreamArts ERP System'
        });

        // Add header
        this.addHeader(doc, options);

        // Add report title
        doc.setFontSize(18);
        doc.setTextColor(40, 40, 40);
        doc.text('SALES REPORT', 105, 40, { align: 'center' });

        // Add date range if provided
        if (options.startDate && options.endDate) {
            doc.setFontSize(12);
            doc.setTextColor(100, 100, 100);
            doc.text(`Date Range: ${options.startDate} to ${options.endDate}`, 105, 50, { align: 'center' });
        }

        // Add summary statistics
        this.addSummary(doc, salesData, 60);

        // Add sales table
        this.addSalesTable(doc, salesData, 80);

        // Add footer
        this.addFooter(doc);

        // Generate filename
        const filename = this.generateFilename(options);

        // Save the PDF
        doc.save(filename);
    }

    addHeader(doc) {
        // Company logo and header
        doc.setFontSize(16);
        doc.setTextColor(59, 130, 246); // Indigo color
        doc.text('DREAMARTS ERP', 20, 20);
        
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text('Sales Management System', 20, 27);
        
        // Current date
        const currentDate = new Date().toLocaleDateString();
        doc.text(`Generated: ${currentDate}`, 170, 20, { align: 'right' });
    }

    addSummary(doc, salesData, yPosition) {
        const summary = this.calculateSummary(salesData);
        
        doc.setFontSize(12);
        doc.setTextColor(40, 40, 40);
        
        // Summary box
        doc.setFillColor(240, 240, 240);
        doc.rect(20, yPosition - 5, 170, 25, 'F');
        
        doc.text(`Total Sales: ${this.formatCurrency(summary.totalSales)}`, 25, yPosition + 5);
        doc.text(`Total Received: ${this.formatCurrency(summary.totalReceived)}`, 25, yPosition + 12);
        doc.text(`Outstanding: ${this.formatCurrency(summary.totalOutstanding)}`, 100, yPosition + 5);
        doc.text(`Number of Sales: ${summary.totalCount}`, 100, yPosition + 12);
    }

    addSalesTable(doc, salesData, startY) {
        const tableColumns = [
            { header: 'Date', dataKey: 'date', width: 25 },
            { header: 'Customer', dataKey: 'customer', width: 40 },
            { header: 'Product', dataKey: 'product', width: 35 },
            { header: 'Amount', dataKey: 'amount', width: 30 },
            { header: 'Received', dataKey: 'received', width: 30 },
            { header: 'Balance', dataKey: 'balance', width: 30 }
        ];

        const tableRows = salesData.map(sale => ({
            date: sale.date,
            customer: sale.customer,
            product: sale.product || 'N/A',
            amount: this.formatCurrency(sale.amount),
            received: this.formatCurrency(sale.received),
            balance: this.formatCurrency(sale.amount - sale.received)
        }));

        // Table settings
        doc.autoTable({
            startY: startY,
            head: [tableColumns.map(col => col.header)],
            body: tableRows.map(row => tableColumns.map(col => row[col.dataKey])),
            theme: 'grid',
            headStyles: {
                fillColor: [59, 130, 246],
                textColor: 255,
                fontStyle: 'bold'
            },
            alternateRowStyles: {
                fillColor: [240, 240, 240]
            },
            columnStyles: {
                3: { halign: 'right' },
                4: { halign: 'right' },
                5: { halign: 'right' }
            },
            margin: { left: 20, right: 20 }
        });
    }

    addFooter(doc) {
        const pageCount = doc.internal.getNumberOfPages();
        
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(100, 100, 100);
            doc.text(`Page ${i} of ${pageCount}`, 105, 285, { align: 'center' });
            doc.text('Confidential - DreamArts ERP System', 105, 290, { align: 'center' });
        }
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

    generateFilename(options) {
        let filename = 'sales_report';
        
        if (options.startDate && options.endDate) {
            filename += `_${options.startDate}_to_${options.endDate}`;
        }
        
        filename += `_${new Date().toISOString().slice(0, 10)}.pdf`;
        
        return filename;
    }

    // Additional export methods for other report types
    async exportPurchasesReport(purchasesData, options = {}) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Set document properties
        doc.setProperties({
            title: 'Purchases Report',
            subject: 'Purchases Data Export',
            author: 'DreamArts ERP',
            keywords: 'purchases, report, export',
            creator: 'DreamArts ERP System'
        });

        // Add header
        this.addHeader(doc, options);

        // Add report title
        doc.setFontSize(18);
        doc.setTextColor(40, 40, 40);
        doc.text('PURCHASES REPORT', 105, 40, { align: 'center' });

        // Add date range if provided
        if (options.startDate && options.endDate) {
            doc.setFontSize(12);
            doc.setTextColor(100, 100, 100);
            doc.text(`Date Range: ${options.startDate} to ${options.endDate}`, 105, 50, { align: 'center' });
        }

        // Add summary statistics
        this.addPurchasesSummary(doc, purchasesData, 60);

        // Add purchases table
        this.addPurchasesTable(doc, purchasesData, 80);

        // Add footer
        this.addFooter(doc);

        // Generate filename
        const filename = this.generatePurchasesFilename(options);

        // Save the PDF
        doc.save(filename);
    }

    async exportExpensesReport(expensesData, options = {}) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Set document properties
        doc.setProperties({
            title: 'Expenses Report',
            subject: 'Expenses Data Export',
            author: 'DreamArts ERP',
            keywords: 'expenses, report, export',
            creator: 'DreamArts ERP System'
        });

        // Add header
        this.addHeader(doc, options);

        // Add report title
        doc.setFontSize(18);
        doc.setTextColor(40, 40, 40);
        doc.text('EXPENSES REPORT', 105, 40, { align: 'center' });

        // Add date range if provided
        if (options.startDate && options.endDate) {
            doc.setFontSize(12);
            doc.setTextColor(100, 100, 100);
            doc.text(`Date Range: ${options.startDate} to ${options.endDate}`, 105, 50, { align: 'center' });
        }

        // Add summary statistics
        this.addExpensesSummary(doc, expensesData, 60);

        // Add expenses table
        this.addExpensesTable(doc, expensesData, 80);

        // Add footer
        this.addFooter(doc);

        // Generate filename
        const filename = this.generateExpensesFilename(options);

        // Save the PDF
        doc.save(filename);
    }

    addPurchasesSummary(doc, purchasesData, yPosition) {
        const summary = this.calculatePurchasesSummary(purchasesData);
        
        doc.setFontSize(12);
        doc.setTextColor(40, 40, 40);
        
        // Summary box
        doc.setFillColor(240, 240, 240);
        doc.rect(20, yPosition - 5, 170, 25, 'F');
        
        doc.text(`Total Purchases: ${this.formatCurrency(summary.totalPurchases)}`, 25, yPosition + 5);
        doc.text(`Total Paid: ${this.formatCurrency(summary.totalPaid)}`, 25, yPosition + 12);
        doc.text(`Outstanding: ${this.formatCurrency(summary.totalOutstanding)}`, 100, yPosition + 5);
        doc.text(`Number of Purchases: ${summary.totalCount}`, 100, yPosition + 12);
    }

    addExpensesSummary(doc, expensesData, yPosition) {
        const summary = this.calculateExpensesSummary(expensesData);
        
        doc.setFontSize(12);
        doc.setTextColor(40, 40, 40);
        
        // Summary box
        doc.setFillColor(240, 240, 240);
        doc.rect(20, yPosition - 5, 170, 25, 'F');
        
        doc.text(`Total Expenses: ${this.formatCurrency(summary.totalExpenses)}`, 25, yPosition + 5);
        doc.text(`Number of Expenses: ${summary.totalCount}`, 25, yPosition + 12);
        
        // Category breakdown (simplified)
        if (summary.categoryBreakdown) {
            const categories = Object.keys(summary.categoryBreakdown);
            if (categories.length > 0) {
                doc.text(`Categories: ${categories.join(', ')}`, 100, yPosition + 5);
            }
        }
    }

    addPurchasesTable(doc, purchasesData, startY) {
        const tableColumns = [
            { header: 'Date', dataKey: 'date', width: 25 },
            { header: 'Supplier', dataKey: 'supplier', width: 40 },
            { header: 'Material', dataKey: 'material', width: 35 },
            { header: 'Amount', dataKey: 'amount', width: 30 },
            { header: 'Paid', dataKey: 'paidAmount', width: 30 },
            { header: 'Balance', dataKey: 'balance', width: 30 }
        ];

        const tableRows = purchasesData.map(purchase => ({
            date: purchase.date,
            supplier: purchase.supplier,
            material: purchase.material,
            amount: this.formatCurrency(purchase.amount),
            paidAmount: this.formatCurrency(purchase.paidAmount),
            balance: this.formatCurrency(purchase.amount - purchase.paidAmount)
        }));

        // Table settings
        doc.autoTable({
            startY: startY,
            head: [tableColumns.map(col => col.header)],
            body: tableRows.map(row => tableColumns.map(col => row[col.dataKey])),
            theme: 'grid',
            headStyles: {
                fillColor: [59, 130, 246],
                textColor: 255,
                fontStyle: 'bold'
            },
            alternateRowStyles: {
                fillColor: [240, 240, 240]
            },
            columnStyles: {
                3: { halign: 'right' },
                4: { halign: 'right' },
                5: { halign: 'right' }
            },
            margin: { left: 20, right: 20 }
        });
    }

    addExpensesTable(doc, expensesData, startY) {
        const tableColumns = [
            { header: 'Date', dataKey: 'date', width: 25 },
            { header: 'Category', dataKey: 'category', width: 35 },
            { header: 'Description', dataKey: 'description', width: 50 },
            { header: 'Amount', dataKey: 'amount', width: 30 },
            { header: 'Account', dataKey: 'account', width: 40 }
        ];

        const tableRows = expensesData.map(expense => ({
            date: expense.date,
            category: expense.category,
            description: expense.description,
            amount: this.formatCurrency(expense.amount),
            account: expense.account
        }));

        // Table settings
        doc.autoTable({
            startY: startY,
            head: [tableColumns.map(col => col.header)],
            body: tableRows.map(row => tableColumns.map(col => row[col.dataKey])),
            theme: 'grid',
            headStyles: {
                fillColor: [59, 130, 246],
                textColor: 255,
                fontStyle: 'bold'
            },
            alternateRowStyles: {
                fillColor: [240, 240, 240]
            },
            columnStyles: {
                3: { halign: 'right' }
            },
            margin: { left: 20, right: 20 }
        });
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

    generatePurchasesFilename(options) {
        let filename = 'purchases_report';
        
        if (options.startDate && options.endDate) {
            filename += `_${options.startDate}_to_${options.endDate}`;
        }
        
        filename += `_${new Date().toISOString().slice(0, 10)}.pdf`;
        
        return filename;
    }

    generateExpensesFilename(options) {
        let filename = 'expenses_report';
        
        if (options.startDate && options.endDate) {
            filename += `_${options.startDate}_to_${options.endDate}`;
        }
        
        filename += `_${new Date().toISOString().slice(0, 10)}.pdf`;
        
        return filename;
    }

    // Additional export methods for other report types
    async exportCustomerStatement(customerData) {
        // Implementation for customer statements
    }

    async exportInventoryReport(inventoryData) {
        // Implementation for inventory reports
    }
}

// Global instance
window.pdfExporter = new PDFExporter();
