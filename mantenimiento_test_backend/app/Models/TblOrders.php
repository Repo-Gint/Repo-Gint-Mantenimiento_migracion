<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TblOrders extends Model {
    use HasFactory; 
    public $timestamps      = false; 
    protected $primaryKey = 'id_order'; 
    protected $table        = 'tbl_orders'; 

    protected $fillable = [
    'id_type_orders',
    'id_area',
    'id_cat_machines',
    'id_machines',
    'delivery_date',
    'id_departaments',
    'id_employee',
    'id_users',
    'id_type_maintenances',
    'id_status_order',
    'id_priority',
    'order_folio',
    'problem_description',
    'conclusion',
    'application',
    'start_date',
    'reassignment_date',
    'end_date',
    'cancellation_date',
];
}