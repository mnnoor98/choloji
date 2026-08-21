import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputText } from 'primeng/inputtext';
import { Tag } from 'primeng/tag';
import { AdminFleetService, FleetConnectivity } from '../../core/services/admin-fleet.service';

type MapStatus = 'Online' | 'Stale' | 'Offline';
interface MapVehicle { registration: string; driver: string; status: MapStatus; speed: number; lastSeen: string; x: number; y: number; }

@Component({
  selector: 'app-live-map', standalone: true,
  imports: [CommonModule, FormsModule, InputText, Tag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="map-page">
      <aside class="vehicle-panel">
        <input pInputText [ngModel]="query()" (ngModelChange)="query.set($event)" placeholder="Search vehicle or driver..." />
        <div class="filters">
          @for (s of statuses; track s) { <button [class.active]="filter() === s" (click)="filter.set(s)">{{ s }}</button> }
        </div>
        <div class="vehicle-list">
          @for (v of visible(); track v.registration) {
            <button class="vehicle-row" [class.selected]="selected()?.registration === v.registration" (click)="selected.set(v)">
              <span class="dot" [class]="v.status.toLowerCase()"></span>
              <span><strong>{{ v.registration }}</strong><small>{{ v.driver }} · {{ v.lastSeen }}</small></span>
              <span>{{ v.speed }} km/h</span>
            </button>
          } @empty { <p class="empty">No vehicles found.</p> }
        </div>
      </aside>
      <section class="map-canvas">
        <div class="road r1"></div><div class="road r2"></div><div class="road r3"></div>
        @for (v of visible(); track v.registration) {
          <button class="marker" [class]="v.status.toLowerCase()" [style.left.%]="v.x" [style.top.%]="v.y" (click)="selected.set(v)" [title]="v.registration"><i class="pi pi-car"></i></button>
        }
        <div class="map-label">Dhaka live operations view</div>
        @if (selected(); as v) {
          <div class="detail-card">
            <button class="close" (click)="selected.set(null)">×</button>
            <h3>{{ v.registration }}</h3><p>{{ v.driver }}</p>
            <div><p-tag [value]="v.status" [severity]="severity(v.status)" /> <strong>{{ v.speed }} km/h</strong></div>
            <small>Last update: {{ v.lastSeen }}</small>
          </div>
        }
      </section>
    </div>
  `,
  styles: [`
    .map-page{display:grid;grid-template-columns:330px 1fr;height:calc(100vh - 104px);min-height:520px;border:1px solid var(--p-surface-200);border-radius:10px;overflow:hidden;background:white}.vehicle-panel{padding:1rem;display:flex;flex-direction:column;gap:.75rem;border-right:1px solid var(--p-surface-200);min-width:0}.filters{display:flex;gap:.3rem;flex-wrap:wrap}.filters button{border:1px solid var(--p-surface-300);background:white;border-radius:99px;padding:.25rem .6rem;font-size:.75rem;cursor:pointer}.filters .active{background:var(--p-primary-color);color:white}.vehicle-list{overflow:auto}.vehicle-row{width:100%;border:0;border-bottom:1px solid var(--p-surface-100);background:white;padding:.75rem .25rem;display:grid;grid-template-columns:10px 1fr auto;gap:.6rem;text-align:left;align-items:center;cursor:pointer}.vehicle-row:hover,.vehicle-row.selected{background:var(--p-primary-50)}.vehicle-row small{display:block;color:var(--p-text-muted-color);margin-top:.2rem}.dot{width:8px;height:8px;border-radius:50%}.online{background:#22c55e}.stale{background:#eab308}.offline{background:#ef4444}.map-canvas{position:relative;overflow:hidden;background-color:#edf2e8;background-image:linear-gradient(#dce6d7 1px,transparent 1px),linear-gradient(90deg,#dce6d7 1px,transparent 1px);background-size:48px 48px}.road{position:absolute;background:#fff;border:2px solid #d8dee5;box-shadow:0 0 0 1px #cbd5e1}.r1{width:120%;height:42px;left:-10%;top:42%;transform:rotate(-8deg)}.r2{height:120%;width:38px;left:60%;top:-10%;transform:rotate(12deg)}.r3{width:80%;height:28px;left:10%;top:72%;transform:rotate(5deg)}.marker{position:absolute;z-index:2;width:34px;height:34px;border:3px solid white;border-radius:50%;color:white;box-shadow:0 2px 8px #47556988;cursor:pointer}.map-label{position:absolute;left:1rem;bottom:1rem;background:#ffffffdd;padding:.4rem .7rem;border-radius:6px;font-size:.75rem}.detail-card{position:absolute;z-index:3;right:1rem;top:1rem;width:240px;background:white;padding:1rem;border-radius:10px;box-shadow:0 8px 30px #33415533}.detail-card h3,.detail-card p{margin:0 0 .5rem}.detail-card div{display:flex;align-items:center;justify-content:space-between;margin:.75rem 0}.close{float:right;border:0;background:none;font-size:1.3rem;cursor:pointer}.empty{text-align:center;color:var(--p-text-muted-color)}@media(max-width:800px){.map-page{grid-template-columns:1fr;height:auto}.vehicle-panel{max-height:330px;border-right:0}.map-canvas{min-height:480px}}
  `]
})
export class LiveMapComponent implements OnInit {
  private readonly fleetApi=inject(AdminFleetService);
  query=signal(''); filter=signal<'All'|MapStatus>('All'); selected=signal<MapVehicle|null>(null);
  statuses: Array<'All'|MapStatus>=['All','Online','Stale','Offline'];
  vehicles=signal<MapVehicle[]>([
    {registration:'DHAKA-23-1234',driver:'Rahim Ali',status:'Online',speed:38,lastSeen:'now',x:29,y:31},
    {registration:'DHAKA-11-9999',driver:'Salam Hossain',status:'Online',speed:22,lastSeen:'1 min ago',x:58,y:48},
    {registration:'CTG-22-5555',driver:'Jamal Mia',status:'Stale',speed:0,lastSeen:'4 min ago',x:74,y:26},
    {registration:'DHAKA-15-7777',driver:'Unassigned',status:'Offline',speed:0,lastSeen:'2 hr ago',x:42,y:70},
    {registration:'CTG-18-2222',driver:'Ahmed Hossain',status:'Online',speed:46,lastSeen:'now',x:80,y:67},
  ]);
  ngOnInit(){this.fleetApi.getSnapshot().subscribe({next:snapshot=>{const located=snapshot.vehicles.filter(v=>v.latitude!==null&&v.longitude!==null);if(!located.length)return;const lats=located.map(v=>v.latitude!),lons=located.map(v=>v.longitude!);const minLat=Math.min(...lats),maxLat=Math.max(...lats),minLon=Math.min(...lons),maxLon=Math.max(...lons);this.vehicles.set(located.map(v=>({registration:v.registration,driver:v.driverName??'Unassigned',status:this.mapStatus(v.connectivity),speed:Math.round(v.speedKph??0),lastSeen:this.lastSeen(v.lastSeenAtUtc),x:10+80*(v.longitude!-minLon)/Math.max(maxLon-minLon,.0001),y:90-80*(v.latitude!-minLat)/Math.max(maxLat-minLat,.0001)})));},error:()=>{/* Retain demo fleet when API is unavailable. */}});}
  visible=computed(()=>{const q=this.query().toLowerCase();return this.vehicles().filter(v=>(this.filter()==='All'||v.status===this.filter())&&(!q||v.registration.toLowerCase().includes(q)||v.driver.toLowerCase().includes(q)));});
  severity(s:MapStatus):'success'|'warn'|'danger'{return s==='Online'?'success':s==='Stale'?'warn':'danger';}
  private mapStatus(s:FleetConnectivity):MapStatus{return s==='Online'||s==='Stale'?s:'Offline';}
  private lastSeen(value:string|null){if(!value)return'Never';const mins=Math.max(0,Math.floor((Date.now()-new Date(value).getTime())/60000));return mins===0?'now':mins<60?`${mins} min ago`:`${Math.round(mins/60)} hr ago`;}
}
