/**
 * 领域常量：角色与订单状态
 * 状态机与 UML 状态图 OrderSystemState.oom 一一对应：
 *
 *   待接单 -> 制作中 -> 待上菜 -> 就餐中 -> 待结账 -> 已完成
 *     |          |                                    |
 *     +----------+--------------> 已取消            归档
 *
 * @author 叶芷欣 (yzx) 学号：2024214387
 */

const ROLE = {
  CUSTOMER: 'customer', // 顾客
  WAITER: 'waiter',     // 服务员
  BOSS: 'boss'          // 餐厅老板
};

const ROLE_NAME = {
  customer: '顾客',
  waiter: '服务员',
  boss: '餐厅老板'
};

const ORDER_STATUS = {
  PENDING: '待接单',
  COOKING: '制作中',
  SERVING: '待上菜',
  DINING: '就餐中',
  PAYING: '待结账',
  DONE: '已完成',
  CANCELED: '已取消'
};

/** 允许的状态流转，键为当前状态，值为可到达的下一状态 */
const STATUS_FLOW = {
  [ORDER_STATUS.PENDING]: [ORDER_STATUS.COOKING, ORDER_STATUS.CANCELED],
  [ORDER_STATUS.COOKING]: [ORDER_STATUS.SERVING, ORDER_STATUS.CANCELED],
  [ORDER_STATUS.SERVING]: [ORDER_STATUS.DINING],
  [ORDER_STATUS.DINING]: [ORDER_STATUS.PAYING],
  [ORDER_STATUS.PAYING]: [ORDER_STATUS.DONE],
  [ORDER_STATUS.DONE]: [],
  [ORDER_STATUS.CANCELED]: []
};

/** 每条流转对应的事件名（写入订单备注，便于追溯） */
const STATUS_EVENT = {
  [`${ORDER_STATUS.PENDING}->${ORDER_STATUS.COOKING}`]: '接单',
  [`${ORDER_STATUS.PENDING}->${ORDER_STATUS.CANCELED}`]: '取消订单',
  [`${ORDER_STATUS.COOKING}->${ORDER_STATUS.SERVING}`]: '制作完成',
  [`${ORDER_STATUS.COOKING}->${ORDER_STATUS.CANCELED}`]: '缺菜取消',
  [`${ORDER_STATUS.SERVING}->${ORDER_STATUS.DINING}`]: '上菜',
  [`${ORDER_STATUS.DINING}->${ORDER_STATUS.PAYING}`]: '呼叫结账',
  [`${ORDER_STATUS.PAYING}->${ORDER_STATUS.DONE}`]: '收款确认'
};

const TABLE_STATUS = {
  FREE: '空闲',
  BUSY: '占用'
};

module.exports = {
  ROLE,
  ROLE_NAME,
  ORDER_STATUS,
  STATUS_FLOW,
  STATUS_EVENT,
  TABLE_STATUS
};
