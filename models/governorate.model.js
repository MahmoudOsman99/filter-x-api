const { DataTypes } = require("sequelize");
const sequelize = require("../config/database").default;

const Governorate = sequelize.define(
  "Governorate",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      // unique: true, // إذا كنت تريد أن يكون الاسم فريدًا أيضًا، يمكنك تفعيل هذا السطر
      comment: "اسم المحافظة",
    },
    code: {
      type: DataTypes.STRING(10),
      // unique: true, // هذا ينشئ فهرسًا فريدًا للعمود 'code'
      comment: "كود المحافظة",
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "هل المحافظة نشطة",
    },
    delivery_cost: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      comment: "تكلفة التوصيل للمحافظة",
    },
    notes: {
      type: DataTypes.TEXT,
      comment: "ملاحظات",
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      onUpdate: DataTypes.NOW,
    },
  },
  {
    tableName: "governorates",
    timestamps: false, // We handle timestamps manually
    // indexes: [
    //   { fields: ["name"] },
    //   // تم إزالة { fields: ["code"] } من هنا لأنه تم تعريفه كـ unique: true في تعريف العمود نفسه
    //   { fields: ["is_active"] },
    // ],
  }
);

module.exports = Governorate;




// const { DataTypes } = require("sequelize");
// const sequelize = require("../config/database");

// const Governorate = sequelize.define(
//   "Governorate",
//   {
//     id: {
//       type: DataTypes.INTEGER,
//       primaryKey: true,
//       autoIncrement: true,
//     },
//     name: {
//       type: DataTypes.STRING(100),
//       allowNull: false,
//       // unique: true,
//       comment: "اسم المحافظة",
//     },
//     code: {
//       type: DataTypes.STRING(10),
//       // unique: true,
//       comment: "كود المحافظة",
//     },
//     is_active: {
//       type: DataTypes.BOOLEAN,
//       defaultValue: true,
//       comment: "هل المحافظة نشطة",
//     },
//     delivery_cost: {
//       type: DataTypes.DECIMAL(10, 2),
//       defaultValue: 0,
//       comment: "تكلفة التوصيل للمحافظة",
//     },
//     notes: {
//       type: DataTypes.TEXT,
//       comment: "ملاحظات",
//     },
//     created_at: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//     updated_at: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//       onUpdate: DataTypes.NOW,
//     },
//   },
//   {
//     tableName: "governorates",
//     timestamps: false, // We handle timestamps manually
//     indexes: [
//       { fields: ["name"] },
//       { fields: ["code"] },
//       { fields: ["is_active"] },
//     ],
//   }
// );

// module.exports = Governorate;


