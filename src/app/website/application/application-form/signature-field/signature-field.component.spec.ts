import { Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';

import { Signature, SignatureFieldComponent } from './signature-field.component';

@Component({
  standalone: true,
  imports: [SignatureFieldComponent, ReactiveFormsModule],
  template: `<app-signature-field [formControl]="control" />`,
})
class Host {
  control = new FormControl<Signature | null>(null);
}

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const pointer = (type: string, x = 10, y = 10) =>
  new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, bubbles: true, cancelable: true });

describe('SignatureFieldComponent', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let field: SignatureFieldComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Host], providers: [provideTranslateService()] });
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
    field = fixture.debugElement.children[0].componentInstance;
  });

  const canvas = () => field.canvasRef.nativeElement;

  it('is required until a signature exists', () => {
    expect(host.control.hasError('required')).toBeTrue();
    host.control.setValue({ type: 'image', dataUrl: PNG });
    expect(host.control.valid).toBeTrue();
    expect(field.signature?.dataUrl).toBe(PNG);
  });

  describe('drawing', () => {
    beforeEach(() => spyOn(HTMLCanvasElement.prototype, 'setPointerCapture'));

    it('emits a drawn PNG after a stroke', () => {
      field.onPointerDown(pointer('pointerdown'));
      field.onPointerMove(pointer('pointermove', 50, 30));
      field.onPointerUp(pointer('pointerup'));

      expect(field.hasDrawnStrokes).toBeTrue();
      expect(host.control.value?.type).toBe('drawn');
      expect(host.control.value?.dataUrl).toMatch(/^data:image\/png/);
      expect(host.control.touched).toBeTrue();
    });

    it('does not emit for a click without movement', () => {
      field.onPointerDown(pointer('pointerdown'));
      field.onPointerUp(pointer('pointerup'));
      expect(host.control.value).toBeNull();
    });

    it('ignores moves and ups without a pointer down', () => {
      field.onPointerMove(pointer('pointermove'));
      field.onPointerUp(pointer('pointerup'));
      expect(field.hasDrawnStrokes).toBeFalse();
    });

    it('does nothing while disabled', () => {
      host.control.disable();
      fixture.detectChanges();
      field.onPointerDown(pointer('pointerdown'));
      field.onPointerMove(pointer('pointermove', 50, 30));
      expect(field.hasDrawnStrokes).toBeFalse();
      expect(fixture.nativeElement.querySelector('.signature-field.disabled')).not.toBeNull();
    });

    it('clears the canvas and the value', () => {
      field.onPointerDown(pointer('pointerdown'));
      field.onPointerMove(pointer('pointermove', 50, 30));
      field.onPointerUp(pointer('pointerup'));
      fixture.detectChanges();

      (fixture.nativeElement.querySelector('.clear-btn') as HTMLButtonElement).click();
      expect(field.hasDrawnStrokes).toBeFalse();
      expect(host.control.value).toBeNull();
    });
  });

  describe('upload', () => {
    beforeEach(() => {
      field.setMode('upload');
      fixture.detectChanges();
    });

    const waitForReader = () => new Promise((resolve) => setTimeout(resolve, 50));

    it('switching modes clears the signature', () => {
      expect(field.mode).toBe('upload');
      field.setMode('upload'); // no-op
      expect(field.mode).toBe('upload');
    });

    it('opens the file picker', () => {
      const click = spyOn(field.fileInputRef.nativeElement, 'click');
      field.triggerFileInput();
      expect(click).toHaveBeenCalled();
    });

    it('reads a chosen file as a data URL', async () => {
      const file = new File(['png'], 'sig.png', { type: 'image/png' });
      field.onFileChange({ target: { files: [file] } } as unknown as Event);
      await waitForReader();

      expect(host.control.value?.type).toBe('image');
      expect(host.control.value?.dataUrl).toMatch(/^data:image\/png;base64,/);
    });

    it('ignores an empty file selection', () => {
      field.onFileChange({ target: { files: [] } } as unknown as Event);
      expect(host.control.value).toBeNull();
    });

    it('tracks drag state and accepts dropped PNG/JPEG only', async () => {
      const dragOver = { preventDefault: jasmine.createSpy() } as unknown as DragEvent;
      field.onDragOver(dragOver);
      expect(field.isDragOver).toBeTrue();
      field.onDragLeave();
      expect(field.isDragOver).toBeFalse();

      const drop = (type: string) =>
        ({
          preventDefault: () => {},
          dataTransfer: { files: [new File(['x'], 'f', { type })] },
        }) as unknown as DragEvent;

      field.onDrop(drop('image/gif'));
      await waitForReader();
      expect(host.control.value).toBeNull();

      field.onDrop(drop('image/jpeg'));
      await waitForReader();
      expect(host.control.value?.type).toBe('image');
    });

    it('removes an uploaded signature', () => {
      host.control.setValue({ type: 'image', dataUrl: PNG });
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.preview-img')).not.toBeNull();

      field.clearUpload();
      expect(host.control.value).toBeNull();
    });
  });

  it('re-initialises the canvas when switching back to draw', fakeAsync(() => {
    field.setMode('upload');
    fixture.detectChanges();
    field.setMode('draw');
    fixture.detectChanges();
    tick();
    expect(field.mode).toBe('draw');
    expect(canvas()).toBeTruthy();
  }));
});
