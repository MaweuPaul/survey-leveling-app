/**
 * Tests for Access Control Utilities
 */

import { describe, it, expect } from 'vitest';
import {
  hasInstrumentAccess,
  buildInstrumentAccessFilter,
  isValidObjectId,
} from '../../utils/accessControl.js';
import mongoose from 'mongoose';

describe('Access Control Utilities', () => {
  describe('hasInstrumentAccess', () => {
    it('should grant access to admin users regardless of ownership or company', () => {
      const adminUser = { id: '123', role: 'admin' };
      const instrument = {
        company: 'TestCo',
        createdBy: '456', // Different user ID
      };

      expect(hasInstrumentAccess(adminUser, instrument)).toBe(true);
    });

    it('should grant access to surveyors from the same company', () => {
      const surveyorUser = {
        id: '123',
        role: 'surveyor',
        company: 'TestCo',
      };
      const instrument = {
        company: 'TestCo',
        createdBy: '456', // Different user ID
      };

      expect(hasInstrumentAccess(surveyorUser, instrument)).toBe(true);
    });

    it('should deny access to surveyors from different companies', () => {
      const surveyorUser = {
        id: '123',
        role: 'surveyor',
        company: 'TestCo',
      };
      const instrument = {
        company: 'OtherCo',
        createdBy: '456',
      };

      expect(hasInstrumentAccess(surveyorUser, instrument)).toBe(false);
    });

    it('should handle case-insensitive company name matching', () => {
      const surveyorUser = {
        id: '123',
        role: 'surveyor',
        company: 'testco',
      };
      const instrument = {
        company: 'TestCo',
        createdBy: '456',
      };

      expect(hasInstrumentAccess(surveyorUser, instrument)).toBe(true);
    });

    it('should grant access to users who created the instrument', () => {
      const regularUser = {
        id: '123',
        role: 'user',
      };
      const instrument = {
        company: 'TestCo',
        createdBy: '123', // Same user ID
      };

      expect(hasInstrumentAccess(regularUser, instrument)).toBe(true);
    });

    it('should deny access to users who did not create the instrument', () => {
      const regularUser = {
        id: '123',
        role: 'user',
      };
      const instrument = {
        company: 'TestCo',
        createdBy: '456', // Different user ID
      };

      expect(hasInstrumentAccess(regularUser, instrument)).toBe(false);
    });

    it('should handle ObjectId for createdBy', () => {
      const regularUser = {
        id: '507f1f77bcf86cd799439011',
        role: 'user',
      };
      const instrument = {
        company: 'TestCo',
        createdBy: new mongoose.Types.ObjectId('507f1f77bcf86cd799439011'),
      };

      expect(hasInstrumentAccess(regularUser, instrument)).toBe(true);
    });
  });

  describe('buildInstrumentAccessFilter', () => {
    it('should return empty filter for admin users', () => {
      const adminUser = { id: '123', role: 'admin' };
      const filter = buildInstrumentAccessFilter(adminUser);

      expect(filter).toEqual({});
    });

    it('should filter by company for surveyor users', () => {
      const surveyorUser = {
        id: '123',
        role: 'surveyor',
        company: 'TestCo',
      };
      const filter = buildInstrumentAccessFilter(surveyorUser);

      expect(filter.company).toBeInstanceOf(RegExp);
      expect(filter.company.toString()).toMatch(/TestCo/i);
    });

    it('should filter by creator ID for non-admin, non-surveyor users', () => {
      const regularUser = {
        id: '123',
        role: 'user',
      };
      const filter = buildInstrumentAccessFilter(regularUser);

      expect(filter).toEqual({ createdBy: '123' });
    });
  });

  describe('isValidObjectId', () => {
    it('should return true for valid ObjectId strings', () => {
      expect(isValidObjectId('507f1f77bcf86cd799439011')).toBe(true);
    });

    it('should return false for invalid ObjectId strings', () => {
      expect(isValidObjectId('invalid-id')).toBe(false);
      expect(isValidObjectId('')).toBe(false);
      expect(isValidObjectId(123)).toBe(false);
    });

    it('should return true for valid ObjectId instances', () => {
      const objectId = new mongoose.Types.ObjectId();
      expect(isValidObjectId(objectId)).toBe(true);
    });
  });
});
