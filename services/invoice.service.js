// this is a service file for invoice model
// You can add custom methods here for complex business logic related to invoices
// For example, generating invoice summaries, calculating totals, etc.

// Example: A method to calculate the total amount for a given invoice including its items
const { Invoice, InvoiceItem } = require("../models");
// const { invoiceItemSchema } = require("../middleware/validation");
const  invoiceSchema  = require("../middleware/validation");



exports.calculateInvoiceTotal = async (invoiceId) => {
    const invoice = await Invoice.findByPk(invoiceId, {
        include: [{ model: InvoiceItem }],
    });

    if (!invoice) {
        throw new Error("Invoice not found");
    }

    const totalAmount = invoice.InvoiceItems.reduce((acc, item) => acc + parseFloat(item.amount || 0), 0);
    return totalAmount;
};

// You can add more methods as needed for your application's requirements
// For example, generating invoice summaries, calculating totals, etc.
// Example: A method to generate a summary of an invoice
exports.generateInvoiceSummary = async (invoiceId) => {
    const invoice = await Invoice.findByPk(invoiceId, {
        include: [{ model: InvoiceItem }],
    });

    if (!invoice) {
        throw new Error("Invoice not found");
    }

    const totalAmount = invoice.InvoiceItems.reduce((acc, item) => acc + parseFloat(item.amount || 0), 0);
    const itemCount = invoice.InvoiceItems.length;

    return {
        invoiceId: invoice.id,
        clientId: invoice.client_id,
        date: invoice.date,
        totalAmount,
        itemCount,
    };
};

// You can add more methods as needed for your application's requirements 
// invoice number must be year + month + 3 digits number with leading zeros
// for example 202404001
// check the last invoice number in the database and increment it by 1
exports.generateInvoiceNumber = async () => {
    const lastInvoice = await Invoice.findOne({
        order: [["created_at", "DESC"]],
    });
    let newInvoiceNumber = new Date().getFullYear().toString();
    newInvoiceNumber += (new Date().getMonth() + 1).toString().padStart(2, "0");
    if (lastInvoice) {
        const lastNumber = parseInt(lastInvoice.invoice_number.slice(-3));
        const nextNumber = (lastNumber + 1).toString().padStart(3, "0");
        newInvoiceNumber += nextNumber;
    } else {
        newInvoiceNumber += "001";
    }
    console.log('Generated Invoice Number:', newInvoiceNumber);
    return newInvoiceNumber;
};
// check if the generated invoice number already exists in the database
// if exists, generate a new one
// you can use a loop to check until you find a unique number
// but be careful to avoid infinite loops in case of an error
// you can set a maximum number of attempts
// Example:
exports.generateUniqueInvoiceNumber = async () => {
    const maxAttempts = 5;
    let attempt = 0;
    let uniqueInvoiceNumber;

    while (attempt < maxAttempts) {
        uniqueInvoiceNumber = await this.generateInvoiceNumber();
        const existingInvoice = await Invoice.findOne({
            where: { invoice_number: uniqueInvoiceNumber },
        });

        if (!existingInvoice) {
            return uniqueInvoiceNumber; // Found a unique number
        }

        attempt++;
    }

    throw new Error("Failed to generate a unique invoice number after multiple attempts");
}

// Generate a unique invoice number
// create a function that create the invoice and invoice items in a transaction
// and return the created invoice with its items
// you can use this function in the controller instead of the factory createOne
// to ensure that the invoice number is generated and the total amount is calculated correctly
// and the invoice and its items are created in a transaction
// to ensure data integrity and use the schema.createInvoice validation
// to ensure that the invoice data is valid
// also, if the invoice is linked to a technical visit, update the visit status to 'completed'
// and if the client is internal or exists in the database, set the total purchases for the client
// by adding the invoice total to the client's total purchases
// Example:
exports.createInvoiceWithItems = async (invoiceData, itemsData) => {
    const sequelize = require("../config/database").default; // Adjust the path as necessary

    const transaction = await sequelize.transaction();

    // get createInvoiceSchema from validation.js
    // Validate invoice data
    // await invoiceSchema.validateAsync(invoiceData);
    await invoiceSchema.schemas.createInvoice.validateAsync(invoiceData);

    // Validate each item data
    for (const item of itemsData) {
        // await invoiceItemSchema.validate(item);
        await invoiceSchema.schemas.createVisitDetail.validateAsync(item);
    }


    try {
        // Generate a unique invoice number
        const invoiceNumber = await this.generateInvoiceNumber();

        // Create the invoice
        const newInvoice = await Invoice.create(
            { ...invoiceData, invoice_number: invoiceNumber },
            { transaction }
        );

        // Create the invoice items
        for (const item of itemsData) {
            await InvoiceItem.create(
                { ...item, invoice_id: newInvoice.id },
                { transaction }
            );
        }

        // Commit the transaction
        await transaction.commit();

        // Fetch the created invoice with its items to return
        const createdInvoice = await Invoice.findByPk(newInvoice.id, {
            include: [{ model: InvoiceItem }],
        });

        return createdInvoice;
    } catch (error) {
        // Rollback the transaction in case of error
        await transaction.rollback();
        throw error;
    }
};




















///////////////////////
// // generate invoice number;
// //
// exports.generateInvoiceNumber = async () => {
//   const lastInvoice = await Invoice.findOne({
//     order: [['createdAt', 'DESC']],
//   });

//   let newInvoiceNumber = 'INV-0001'; // Default starting number
//   if (lastInvoice && lastInvoice.invoice_number) {
//     const lastNumber = parseInt(lastInvoice.invoice_number.split('-')[1], 10);
//     const nextNumber = lastNumber + 1;
//     newInvoiceNumber = `INV-${nextNumber.toString().padStart(4, '0')}`;
//   }

//   return newInvoiceNumber;
// };

// invoice number must be year + month + 3 digits number with leading zeros
// for example 202404001
// check the last invoice number in the database and increment it by 1
// const lastInvoice = await Invoice.findOne({
//   order: [["createdAt", "DESC"]],
// });
// let newInvoiceNumber = "INV-" + new Date().getFullYear().toString();
// newInvoiceNumber += (new Date().getMonth() + 1).toString().padStart(2, "0");
// if (lastInvoice) {
//   const lastNumber = parseInt(lastInvoice.invoice_number.slice(-3));
//   const nextNumber = (lastNumber + 1).toString().padStart(3, "0");
//   newInvoiceNumber += nextNumber;
// } else {
//   newInvoiceNumber += "001";
// }