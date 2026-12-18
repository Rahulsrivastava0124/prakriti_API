'use strict';

/* returnSaleNew settled Super Admin returns but left a fully returned sale and
   its purchase on "return_pending". Move those to "returned" - only where the
   sale has a return and every return of it is completed. */
module.exports = {
  async up (queryInterface) {
    const settled = `
      SELECT s.id FROM sales s
      WHERE s.status = 'return_pending'
        AND EXISTS (SELECT 1 FROM returns r WHERE r.table_type = 'sales' AND r.table_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM returns r WHERE r.table_type = 'sales' AND r.table_id = s.id AND r.status <> 'completed')`;

    const ids = (await queryInterface.sequelize.query(settled, {
      type: queryInterface.sequelize.QueryTypes.SELECT,
    })).map((row) => row.id);
    if (!ids.length) return;

    await queryInterface.bulkUpdate('purchases', { status: 'returned' }, { sale_id: ids, status: 'return_pending' });
    await queryInterface.bulkUpdate('sales', { status: 'returned' }, { id: ids });
  },

  // which rows were stuck is not kept, and "returned" is the right state for them
  async down () {},
};
